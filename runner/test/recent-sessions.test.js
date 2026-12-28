import { spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import assert from "node:assert/strict";
import { claudeArgsOf } from "../src/claude/claude-process.js";
import { createRunner } from "../src/composition.js";
import { isSameFolder } from "../src/infra/folder-path.js";
import { createOpenSessionIds } from "../src/infra/open-session-ids.js";
import { createSessionRecords } from "../src/infra/session-records.js";
import { createRecentSessions } from "../src/sessions/recent-sessions.js";
import { createSessionRegistry } from "../src/sessions/session-registry.js";
import { claudeFolder } from "./support/claude-folder.js";
import { fakeClaudeLauncher } from "./support/fake-claude-process.js";
import { listenOnFetchablePort } from "./support/listen-on-fetchable-port.js";
import { processWideSecretFile, runnerTokenOf } from "./support/runner-token.js";

const OFFICE = "http://localhost:8420";
const NOW = Date.parse("2026-12-01T12:00:00Z");
const MINUTE = 60_000;
const PIECE_BYTES = 64 * 1024;
const idOf = (number) => `${String(number).padStart(8, "0")}-1111-4222-8333-444444444444`;

const recentIn = (claudeDir) => createRecentSessions({
  ...createSessionRecords(claudeDir), readOpenSessionIds: createOpenSessionIds(claudeDir), isSameFolder, now: () => NOW,
});

function finishedPid() {
  return spawnSync(process.execPath, ["-e", ""]).pid;
}

test("lists the folder's sessions, the latest first, with title and branch", (t) => {
  const { claudeDir, project, record, running } = claudeFolder(t);
  running(finishedPid(), idOf(9));
  record(idOf(1), [{ type: "user", cwd: project, gitBranch: "main" }, { type: "ai-title", aiTitle: "Primeiro" }, { type: "ai-title", aiTitle: "Corrige o carrinho" }, { type: "user", cwd: project, gitBranch: "feat/frete" }], { at: NOW - 60 * MINUTE });
  record(idOf(2), [{ type: "user", cwd: project }, { type: "custom-title", customTitle: "Frete" }, { type: "ai-title", aiTitle: "Outro" }], { at: NOW - 30 * MINUTE });
  record(idOf(3), [{ type: "user", cwd: project }, { type: "last-prompt", lastPrompt: "rode\n  os testes" }, { type: "last-prompt", leafUuid: "x" }], { at: NOW - 90 * MINUTE });

  assert.deepEqual(recentIn(claudeDir).list(project), [
    { id: idOf(2), title: "Frete", gitBranch: "", lastActiveAt: NOW - 30 * MINUTE, isOpen: false },
    { id: idOf(1), title: "Corrige o carrinho", gitBranch: "feat/frete", lastActiveAt: NOW - 60 * MINUTE, isOpen: false },
    { id: idOf(3), title: "rode os testes", gitBranch: "", lastActiveAt: NOW - 90 * MINUTE, isOpen: false },
  ]);
});

test("leaves out what is not a session of the folder", (t) => {
  const { claudeDir, project, root, record } = claudeFolder(t);
  // Both names become loja-online on disk, so only the folder written in the record tells them apart.
  const lookalike = join(root, "loja.online");
  record(idOf(1), [{ cwd: lookalike }, { type: "ai-title", aiTitle: "De outra pasta" }]);
  record("notes", [{ cwd: project }, { type: "ai-title", aiTitle: "Sem formato de sessão" }]);
  record(idOf(2), [{ cwd: project }]);
  record(idOf(3), ["not json", "null", "7"]);

  assert.deepEqual(recentIn(claudeDir).list(project), []);
  assert.deepEqual(recentIn(claudeDir).list(join(root, "missing")), []);
  assert.deepEqual(recentIn(join(root, "no-claude")).list(project), []);
});

test("reads only the ends of a long record", (t) => {
  const { claudeDir, project, record } = claudeFolder(t);
  const filler = { type: "assistant", text: "x".repeat(PIECE_BYTES * 2) };
  record(idOf(1), [{ cwd: project }, filler, { type: "ai-title", aiTitle: "No meio" }, filler, { type: "ai-title", aiTitle: "No fim" }]);
  assert.deepEqual(recentIn(claudeDir).list(project).map(({ title }) => title), ["No fim"]);
});

test("stops at twenty sessions", (t) => {
  const { claudeDir, project, record } = claudeFolder(t);
  for (let number = 1; number <= 23; number += 1) record(idOf(number), [{ cwd: project }, { type: "ai-title", aiTitle: String(number) }], { at: NOW + number * MINUTE });
  const listed = recentIn(claudeDir).list(project);
  assert.deepEqual([listed.length, listed[0].title, listed.at(-1).title], [20, "23", "4"]);
});

test("a session is open while its process runs or while the office holds it", (t) => {
  const { claudeDir, project, record, running } = claudeFolder(t);
  for (const number of [1, 2, 3]) record(idOf(number), [{ cwd: project }, { type: "ai-title", aiTitle: String(number) }], { at: NOW - number * MINUTE });
  running(process.pid, idOf(1));
  running(finishedPid(), idOf(2));
  writeFileSync(join(claudeDir, "sessions", "broken.json"), "{");
  assert.deepEqual(recentIn(claudeDir).list(project, new Set([idOf(3)])).map(({ isOpen }) => isOpen), [true, false, true]);
});

test("a Claude Code that does not list its processes has its latest records taken as open", (t) => {
  const { claudeDir, project, record } = claudeFolder(t);
  record(idOf(1), [{ cwd: project }, { type: "ai-title", aiTitle: "Agora" }], { at: NOW - 9 * MINUTE });
  record(idOf(2), [{ cwd: project }, { type: "ai-title", aiTitle: "Antes" }], { at: NOW - 11 * MINUTE });
  assert.deepEqual(recentIn(claudeDir).list(project).map(({ isOpen }) => isOpen), [true, false]);
});

const FOLDER = "/projects/demo";
function registryWith(listed) {
  const claude = fakeClaudeLauncher();
  const recentSessions = { list: (folder, openHere) => listed.map((session) => ({ ...session, isOpen: session.isOpen || openHere.has(session.id) })) };
  return { claude, registry: createSessionRegistry({ startProcess: claude.startProcess, isDirectory: (path) => path === FOLDER, recentSessions }) };
}
const resumeIn = (registry, resume) => registry.open({ cwd: FOLDER, prompt: "continue", resume });

test("resumes a listed session under its own id, and only once at a time", () => {
  const { registry, claude } = registryWith([{ id: idOf(1), isOpen: false }]);
  const { session } = resumeIn(registry, idOf(1));
  assert.equal(claude.processes[0].resume, idOf(1));
  assert.equal(session.summary().sessionId, idOf(1));
  assert.match(resumeIn(registry, idOf(1)).error, /ainda está aberta/);
  session.stop();
  assert.ok(resumeIn(registry, idOf(1)).session);
  assert.equal(claude.processes.length, 2);
});

test("refuses what the list does not offer, without starting a process", () => {
  const { registry, claude } = registryWith([{ id: idOf(1), isOpen: true }]);
  assert.match(resumeIn(registry, idOf(1)).error, /ainda está aberta/);
  for (const resume of [idOf(2), "", "--dangerously-skip-permissions", { id: idOf(1) }, [idOf(1)], true]) {
    assert.match(resumeIn(registry, resume).error, /não está entre as recentes/);
  }
  assert.equal(claude.processes.length, 0);
});

test("only a resumed session reaches Claude Code with --resume", () => {
  assert.deepEqual(claudeArgsOf({ model: "opus", extra: ["--plugin-dir", "p"], resume: idOf(1) }).slice(-6), ["--model", "opus", "--plugin-dir", "p", "--resume", idOf(1)]);
  assert.ok(!claudeArgsOf({}).includes("--resume"));
});

test("the page reads the list and resumes from it, with the runner's token", async (t) => {
  const { claudeDir, project, record } = claudeFolder(t);
  mkdirSync(join(claudeDir, "sessions"), { recursive: true });
  record(idOf(1), [{ cwd: project }, { type: "ai-title", aiTitle: "Frete" }]);
  const claude = fakeClaudeLauncher({ sessionId: idOf(1) });
  const { server } = createRunner({ allowedOrigins: [OFFICE], startProcess: claude.startProcess, secretFile: processWideSecretFile(), claudeDir });
  const base = await listenOnFetchablePort(server);
  t.after(() => { server.closeAllConnections(); server.close(); });
  const recentUrl = `${base}/sessions/recent?cwd=${encodeURIComponent(project)}`;
  assert.equal((await fetch(recentUrl, { headers: { Origin: OFFICE } })).status, 401);

  const headers = { Authorization: `Bearer ${await runnerTokenOf(base, OFFICE)}`, "Content-Type": "application/json", Origin: OFFICE };
  const readRecent = async (url) => (await (await fetch(url, { headers })).json()).sessions;
  const open = (resume) => fetch(`${base}/sessions`, { method: "POST", headers, body: JSON.stringify({ cwd: project, prompt: "continue", resume }) });
  assert.deepEqual((await readRecent(recentUrl)).map(({ id, title, isOpen }) => ({ id, title, isOpen })), [{ id: idOf(1), title: "Frete", isOpen: false }]);
  assert.deepEqual(await readRecent(`${base}/sessions/recent`), []);

  assert.equal((await open(idOf(2))).status, 400);
  assert.equal((await open(idOf(1))).status, 201);
  assert.deepEqual(claude.processes.map(({ cwd, resume, sent }) => ({ cwd, resume, sent })), [{ cwd: project, resume: idOf(1), sent: ["continue"] }]);
  assert.equal((await readRecent(recentUrl))[0].isOpen, true);
});
