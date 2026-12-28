import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createOffice } from "../src/composition.js";
import { createClaudeMemory } from "../src/memory/application/claude-memory.js";
import { claudeMemoryNotesOf } from "../src/memory/domain/claude-memory-notes.js";
import { createClaudeProjectFinder } from "../src/memory/domain/claude-memory-projects.js";
import { createClaudeMemoryFolders } from "../src/memory/infra/claude-memory-folders.js";
import { postActivity, postSigned } from "./support/hook-client.js";
import { listenOnFetchablePort } from "./support/listen-on-fetchable-port.js";
import { processWideSecretFile } from "./support/office-secret.js";
import { pairBrowser } from "./support/panel-client.js";

const KEY = "c:/projects/minha-loja";
const FOLDER = "C--projects-minha-loja";
const INDEX = "- [Deploy da staging](deploy.md) — make deploy\n- [Banco](banco.md) — Postgres\n";
const DEPLOY = '---\nname: deploy-staging\ndescription: "Como sobe a staging"\nmetadata:\n  node_type: memory\n  type: project\n---\n\nRoda make deploy. Ver [[banco]] e [[nada]].\n';
const file = (name, text, modifiedAt = 1_000) => ({ name, text, modifiedAt });

test("a note of Claude Code takes the title its index gives, its kind and links that name the other notes", () => {
  const notes = claudeMemoryNotesOf({ folder: FOLDER, files: [file("MEMORY.md", INDEX), file("deploy.md", DEPLOY, 5_000), file("banco.md", "Postgres 16, password=hunter2")] }, KEY);
  assert.deepEqual(notes.map(({ title, kind, source }) => [title, kind, source]), [["Deploy da staging", "project", "claude"], ["Banco", null, "claude"]]);
  assert.equal(notes[0].text, "Roda make deploy. Ver [[Banco]] e [[nada]].");
  assert.deepEqual([notes[0].projectKey, notes[0].updatedAt, notes[0].isPinned], [KEY, 5_000, false]);
  assert.ok(!notes[1].text.includes("hunter2"));
});

test("without an index a note goes by its own name, and an index alone is the note", () => {
  assert.deepEqual(claudeMemoryNotesOf({ folder: FOLDER, files: [file("a.md", "---\nname: regra\ndescription: Só a descrição\n---\n"), file("b.md", "texto"), file("c.md", "")] }, KEY).map(({ title, text }) => [title, text]),
    [["regra", "Só a descrição"], ["b", "texto"]]);
  assert.deepEqual(claudeMemoryNotesOf({ folder: FOLDER, files: [file("MEMORY.md", "Tudo num arquivo só")] }, KEY).map(({ text }) => text), ["Tudo num arquivo só"]);
});

test("a folder is the project the office knows, the one its transcripts name, a neighbor of a known one, or itself", () => {
  const folders = [
    { folder: "c--projects-app-web", workingFolders: ["c:\\projects\\app.web\\src", "C:\\projects\\app.web"] },
    { folder: "c--projects-outro-app", workingFolders: [] },
    { folder: "d--longe", workingFolders: [] },
  ];
  const projectKeyOf = createClaudeProjectFinder(folders, [KEY]);
  assert.equal(projectKeyOf(FOLDER), KEY);
  assert.equal(projectKeyOf("c--projects-app-web"), "c:/projects/app.web");
  assert.equal(projectKeyOf("c--projects-outro-app"), "c:/projects/outro-app");
  assert.equal(projectKeyOf("d--longe"), "d--longe");
});

test("the version moves and the listeners hear only when something was written, edited or removed", async () => {
  let files = [file("deploy.md", DEPLOY)];
  let changes = 0;
  const memory = createClaudeMemory({ readFolders: async () => [{ folder: FOLDER, workingFolders: [], files }], knownProjectKeys: () => [KEY] });
  memory.onChange(() => { changes += 1; });
  await Promise.all([memory.refresh(), memory.refresh()]);
  await memory.refresh();
  assert.deepEqual([changes, memory.version(), memory.notesOf(KEY).length], [1, 1, 1]);
  files = [file("deploy.md", DEPLOY, 2_000)];
  await memory.refresh();
  files = [];
  await memory.refresh();
  assert.deepEqual([changes, memory.all()], [3, []]);
});

function claudeProjects(t) {
  const rootDir = mkdtempSync(join(tmpdir(), "office-claude-memory-"));
  t.after(() => rmSync(rootDir, { recursive: true, force: true }));
  const dir = join(rootDir, FOLDER, "memory");
  mkdirSync(dir, { recursive: true });
  mkdirSync(join(rootDir, "c--projects-sem-memoria"));
  writeFileSync(join(rootDir, FOLDER, "s1.jsonl"), `{"type":"summary"}\n${JSON.stringify({ type: "user", cwd: "C:\\projects\\minha-loja" })}\n`);
  writeFileSync(join(dir, "MEMORY.md"), INDEX);
  writeFileSync(join(dir, "deploy.md"), DEPLOY);
  writeFileSync(join(dir, "rascunho.txt"), "não é nota");
  return { rootDir, dir };
}

test("reads only the notes of the folders that have a memory, and sees a file that changed", async (t) => {
  const { rootDir, dir } = claudeProjects(t);
  const readFolders = createClaudeMemoryFolders({ rootDir });
  const [folder, ...others] = await readFolders();
  assert.deepEqual([folder.folder, folder.workingFolders, folder.files.map(({ name }) => name), others], [FOLDER, ["C:\\projects\\minha-loja"], ["MEMORY.md", "deploy.md"], []]);
  writeFileSync(join(dir, "deploy.md"), "mudou");
  utimesSync(join(dir, "deploy.md"), new Date(9_000_000), new Date(9_000_000));
  assert.equal((await readFolders())[0].files[1].text, "mudou");
  assert.deepEqual(await createClaudeMemoryFolders({ rootDir: join(rootDir, "nada") })(), []);
  assert.deepEqual(await createClaudeMemoryFolders({ rootDir: null })(), []);
});

test("the page and the search get Claude Code's notes beside the office's, but a session gets only the office's", async (t) => {
  const { rootDir } = claudeProjects(t);
  const { server } = createOffice({ webDir: "/nonexistent", secretFile: processWideSecretFile(), transcriptsDir: rootDir });
  const base = await listenOnFetchablePort(server);
  t.after(() => { server.closeAllConnections(); server.close(); });
  const { cookie } = await pairBrowser(base);
  const project = { project_root: "C:\\projects\\minha-loja" };
  const get = async (path) => (await fetch(`${base}${path}`, { headers: { Cookie: cookie } })).json();

  const { notes } = await get("/api/memory");
  assert.deepEqual(notes.map(({ title, source, kind, projectKey }) => [title, source, kind, projectKey]), [["Deploy da staging", "claude", "project", KEY]]);
  assert.deepEqual((await get("/api/state")).memory.counts, { [KEY]: 1 });

  const found = await (await postActivity(base, "/mod/memory/search", { ...project, query: "staging" })).json();
  assert.equal(found.notes[0].source, "claude");
  assert.equal((await postActivity(base, "/mod/memory/forget", { ...project, id: notes[0].id })).status, 404);

  const session = { session_id: "s1", hook_event_name: "SessionStart", cwd: project.project_root };
  assert.deepEqual((await postSigned(base, "/hooks/claude/memory", session)).body, { context: "" });
  await postActivity(base, "/mod/memory/save", { ...project, title: "Regra", text: "Do escritório" });
  const { body } = await postSigned(base, "/hooks/claude/memory", session);
  assert.match(body.context, /### Regra/);
  assert.ok(!body.context.includes("make deploy"));
});
