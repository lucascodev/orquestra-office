import { test } from "node:test";
import assert from "node:assert/strict";
import { createOffice } from "../src/composition.js";
import { postActivity, postSigned } from "./support/hook-client.js";
import { listenOnFetchablePort } from "./support/listen-on-fetchable-port.js";
import { processWideSecretFile } from "./support/office-secret.js";
import { pairBrowser } from "./support/panel-client.js";

const ROOT = "C:\\projects\\loja";
const KEY = "c:/projects/loja";

async function withOffice(run) {
  const { server } = createOffice({ webDir: "/nonexistent", secretFile: processWideSecretFile() });
  const base = await listenOnFetchablePort(server);
  try {
    const { cookie } = await pairBrowser(base);
    const page = {
      get: (path) => fetch(`${base}${path}`, { headers: { Cookie: cookie } }),
      post: (path, body) => fetch(`${base}${path}`, { method: "POST", headers: { Cookie: cookie, Origin: base, "Content-Type": "application/json" }, body: JSON.stringify(body ?? {}) }),
    };
    await run(base, page);
  } finally { server.closeAllConnections(); server.close(); }
}

const saveFromPlugin = (base, fields) => postActivity(base, "/mod/memory/save", { project_root: ROOT, title: "Deploy", text: "Usa make deploy", ...fields });

test("the plugin saves and searches notes in the project of its folder, with the activity token only", () => withOffice(async (base) => {
  const saved = await saveFromPlugin(base, { tags: ["ops"], session_id: "s1" });
  assert.equal(saved.status, 200);
  const { note } = await saved.json();
  assert.deepEqual([note.projectKey, note.title, note.source, note.tags], [KEY, "Deploy", "agent", ["ops"]]);

  const found = await (await postActivity(base, "/mod/memory/search", { project_root: ROOT, query: "deploy" })).json();
  assert.deepEqual(found.notes.map(({ id }) => id), [note.id]);

  const forged = await fetch(`${base}/mod/memory/save`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ project_root: ROOT, title: "x", text: "y" }) });
  assert.equal(forged.status, 401);
  assert.equal((await saveFromPlugin(base, { text: "" })).status, 400);
}));

test("the plugin forgets only notes of its own project", () => withOffice(async (base) => {
  const { note } = await (await saveFromPlugin(base)).json();
  assert.equal((await postActivity(base, "/mod/memory/forget", { project_root: "C:\\projects\\outro", id: note.id })).status, 404);
  assert.equal((await postActivity(base, "/mod/memory/forget", { project_root: ROOT, id: note.id })).status, 200);
}));

test("an agent that updates a pinned note without saying whether to pin it leaves it pinned", () => withOffice(async (base) => {
  await saveFromPlugin(base, { pinned: true });
  const updated = await (await saveFromPlugin(base, { text: "Usa make deploy-tudo" })).json();
  assert.deepEqual([updated.note.isPinned, updated.note.text], [true, "Usa make deploy-tudo"]);
  assert.equal((await (await saveFromPlugin(base, { pinned: false })).json()).note.isPinned, false);
}));

test("a starting session gets its project's memory through a signed answer, and nothing for a project without notes", () => withOffice(async (base) => {
  await saveFromPlugin(base);
  const answer = await postSigned(base, "/hooks/claude/memory", { session_id: "s1", hook_event_name: "SessionStart", cwd: "C:\\projects\\loja\\web", office: { repoRoot: ROOT } });
  assert.equal(answer.isSigned, true);
  assert.match(answer.body.context, /### Deploy\nUsa make deploy/);
  const empty = await postSigned(base, "/hooks/claude/memory", { session_id: "s2", hook_event_name: "SessionStart", cwd: "C:\\projects\\outro" });
  assert.deepEqual(empty.body, { context: "" });
}));

test("the paired page reads every note, writes, pins and forgets notes, and the office state counts them", () => withOffice(async (base, page) => {
  const project = `/api/projects/${encodeURIComponent(KEY)}/memory`;
  const written = await page.post(project, { title: "Regra", text: "Commits em português, ver [[Deploy]]", tags: ["git"] });
  assert.equal(written.status, 200);
  const { note } = await written.json();
  assert.equal(note.source, "person");
  await saveFromPlugin(base);

  const memory = await (await page.get("/api/memory")).json();
  assert.equal(memory.notes.length, 2);
  assert.deepEqual(memory.projectNames, { [KEY]: null });

  const pinned = await (await page.post(project, { id: note.id, title: "Regra", text: note.text, isPinned: true })).json();
  assert.equal(pinned.note.isPinned, true);
  assert.equal((await (await page.get(project)).json()).notes[0].id, note.id);

  const state = await (await page.get("/api/state")).json();
  assert.deepEqual(state.memory.counts, { [KEY]: 2 });
  assert.ok(state.memory.version >= 3);
  assert.ok(!JSON.stringify(state).includes("Commits em português"));

  assert.equal((await page.post(`${project}/${note.id}/forget`)).status, 200);
  assert.equal((await page.post(`${project}/${note.id}/forget`)).status, 404);
}));

test("the memory is closed to a browser that is not paired", () => withOffice(async (base) => {
  assert.equal((await fetch(`${base}/api/memory`)).status, 401);
  const post = await fetch(`${base}/api/projects/${encodeURIComponent(KEY)}/memory`, { method: "POST", headers: { Origin: base, "Content-Type": "application/json" }, body: JSON.stringify({ title: "x", text: "y" }) });
  assert.equal(post.status, 401);
}));
