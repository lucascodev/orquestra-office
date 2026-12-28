import assert from "node:assert/strict";
import { test } from "node:test";
import { createReadChanges } from "../src/changes/application/read-changes.js";
import { createRecordChange } from "../src/changes/application/record-change.js";
import { createRecoverChanges } from "../src/changes/application/recover-changes.js";
import { createChangeBook } from "../src/changes/domain/change-book.js";
import { claudeFileChangeOf, claudeTranscriptChanges } from "../src/claude/claude-file-change.js";
import { createOffice } from "../src/composition.js";
import { postActivity } from "./support/hook-client.js";
import { listenOnFetchablePort } from "./support/listen-on-fetchable-port.js";
import { processWideSecretFile } from "./support/office-secret.js";
import { pairBrowser } from "./support/panel-client.js";

const NOW = 1_800_000_000_000;
const MINUTE = 60_000;
const VERA = "claude:s1";
const OTTO = "claude:s2";
const PATCH = [{ oldStart: 10, oldLines: 2, newStart: 10, newLines: 3, lines: [" keep", "-old", "+new", "+more"] }];

const editOf = (overrides = {}) => ({
  session_id: "s1", cwd: "C:\\Work\\shop", hook_event_name: "PostToolUse", tool_name: "Edit", tool_use_id: "t1",
  tool_input: { file_path: "C:\\Work\\shop\\src\\cart.js", old_string: "old", new_string: "new\nmore" },
  tool_response: { filePath: "C:\\Work\\shop\\src\\cart.js", structuredPatch: PATCH }, ...overrides,
});

function officeOf({ agents = { [VERA]: {}, [OTTO]: {} }, transcripts = {}, startedAt = NOW - 60 * MINUTE } = {}) {
  let now = NOW;
  let nextId = 0;
  const book = createChangeBook();
  const findAgent = (key) => (Object.hasOwn(agents, key) ? { key, startedAt: NOW, endedAt: null, ...agents[key] } : null);
  const recoverChanges = createRecoverChanges({ book, findAgent, readTranscript: (path) => transcripts[path] ?? [], changesFromTranscript: claudeTranscriptChanges, startedAt });
  const record = createRecordChange({ book, recoverChanges });
  const read = createReadChanges({ book, findAgent, recoverChanges, now: () => now });
  return {
    book, read, agents,
    edit(sessionId, path, { afterMs = 0, id = `n${++nextId}`, ...overrides } = {}) {
      now += afterMs;
      record(claudeFileChangeOf(editOf({ session_id: sessionId, tool_use_id: id, tool_response: { filePath: path, structuredPatch: PATCH }, ...overrides }), { now }));
    },
    wait: (ms) => { now += ms; },
  };
}

test("an edit becomes the lines Claude Code numbered, with the path from the project down", () => {
  const { agentKey, change } = claudeFileChangeOf(editOf(), { now: NOW });
  assert.equal(agentKey, VERA);
  assert.deepEqual(change, {
    id: "t1", at: NOW, fileKey: "c:/work/shop/src/cart.js", path: "src/cart.js", isNew: false, added: 2, removed: 1, isClipped: false,
    hunks: [{ oldStart: 10, newStart: 10, lines: PATCH[0].lines }],
  });
});

test("a new file counts every line as added", () => {
  const { change } = claudeFileChangeOf(editOf({ tool_name: "Write", tool_input: { file_path: "/repo/a.js", content: "one\ntwo\n" }, cwd: "/repo", tool_response: { type: "create", filePath: "/repo/a.js", content: "one\ntwo\n", structuredPatch: [] } }), { now: NOW });
  assert.deepEqual([change.isNew, change.added, change.removed, change.hunks], [true, 2, 0, [{ oldStart: 0, newStart: 1, lines: ["+one", "+two"] }]]);
});

test("without a patch the edit still shows what left and what came in, with no line numbers", () => {
  const { change } = claudeFileChangeOf(editOf({ tool_response: { success: true } }), { now: NOW });
  assert.deepEqual(change.hunks, [{ oldStart: null, newStart: null, lines: ["-old", "+new", "+more"] }]);
  assert.deepEqual([change.added, change.removed], [2, 1]);
});

test("other tools, failures and damaged payloads change nothing", () => {
  assert.equal(claudeFileChangeOf(editOf({ tool_name: "Bash" }), { now: NOW }), null);
  assert.equal(claudeFileChangeOf(editOf({ hook_event_name: "PostToolUseFailure" }), { now: NOW }), null);
  assert.equal(claudeFileChangeOf(editOf({ tool_input: {}, tool_response: null }), { now: NOW }), null);
  assert.equal(claudeFileChangeOf(null), null);
  const broken = claudeFileChangeOf(editOf({ tool_response: { filePath: "/repo/a.js", structuredPatch: [{ lines: [3, "+ok"] }, null] } }), { now: NOW });
  assert.deepEqual(broken.change.hunks, [{ oldStart: null, newStart: null, lines: ["+ok"] }]);
});

test("secrets in the lines are masked, a private key across all of its lines", () => {
  const lines = ["-DB_PASSWORD=hunter2", "+API_TOKEN=abcdef", "+-----BEGIN PRIVATE KEY-----", "+MIIabc", "+-----END PRIVATE KEY-----", " done"];
  const { change } = claudeFileChangeOf(editOf({ tool_response: { filePath: "/repo/.env", structuredPatch: [{ oldStart: 1, newStart: 1, lines }] } }), { now: NOW });
  const [hunk] = change.hunks;
  assert.equal(hunk.lines.length, lines.length);
  assert.doesNotMatch(hunk.lines.join("\n"), /hunter2|abcdef|MIIabc/);
  assert.equal(hunk.lines.at(-1), " done");
});

test("a huge change keeps its counts and only the start of its lines", () => {
  const lines = Array.from({ length: 5_000 }, (_, index) => `+${index}`);
  const { change } = claudeFileChangeOf(editOf({ tool_response: { filePath: "/repo/a.js", structuredPatch: [{ oldStart: 0, newStart: 1, lines }] } }), { now: NOW });
  assert.equal(change.added, 5_000);
  assert.equal(change.isClipped, true);
  assert.ok(change.hunks[0].lines.length < 1_000);
});

test("the session's files add up, the last one touched first, and a subagent's file shows in both sheets", () => {
  const office = officeOf({ agents: { [VERA]: {}, [`${VERA}:sub`]: {} } });
  office.edit("s1", "C:/Work/shop/a.js");
  office.edit("s1", "C:/Work/shop/b.js", { afterMs: 1_000, agent_id: "sub" });
  office.edit("s1", "C:/Work/shop/a.js", { afterMs: 1_000 });
  assert.deepEqual(office.read.filesOf(VERA).map(({ path, added, removed, changes }) => [path, added, removed, changes.length]), [["a.js", 4, 2, 2], ["b.js", 2, 1, 1]]);
  assert.deepEqual(office.read.filesOf(`${VERA}:sub`).map(({ path }) => path), ["b.js"]);
  assert.deepEqual(office.read.summaries(), {
    [VERA]: { files: 2, added: 6, removed: 3, conflicts: [] },
    [`${VERA}:sub`]: { files: 1, added: 2, removed: 1, conflicts: [] },
  });
});

test("two open sessions in the same file within half an hour are a conflict for both", () => {
  const office = officeOf();
  office.edit("s1", "C:/Work/shop/src/cart.js");
  office.edit("s2", "c:\\work\\shop\\src\\cart.js", { afterMs: 20 * MINUTE });
  const summaries = office.read.summaries();
  assert.deepEqual(summaries[VERA].conflicts, [{ path: "src/cart.js", withAgentKeys: [OTTO], at: NOW + 20 * MINUTE }]);
  assert.deepEqual(summaries[OTTO].conflicts[0].withAgentKeys, [VERA]);
  office.wait(31 * MINUTE);
  assert.deepEqual(office.read.summaries()[VERA].conflicts, []);
});

test("far apart in time, in another worktree, or with a closed session there is no conflict", () => {
  const apart = officeOf();
  apart.edit("s1", "C:/Work/shop/a.js");
  apart.edit("s2", "C:/Work/shop/a.js", { afterMs: 31 * MINUTE });
  assert.deepEqual(apart.read.summaries()[OTTO].conflicts, []);

  const worktrees = officeOf();
  worktrees.edit("s1", "C:/Work/shop/a.js");
  worktrees.edit("s2", "C:/Work/shop-fix/a.js");
  assert.deepEqual(worktrees.read.summaries()[OTTO].conflicts, []);

  const closed = officeOf({ agents: { [VERA]: { endedAt: NOW }, [OTTO]: {} } });
  closed.edit("s1", "C:/Work/shop/a.js");
  closed.edit("s2", "C:/Work/shop/a.js");
  assert.deepEqual(closed.read.summaries()[OTTO].conflicts, []);
});

test("a session that left the office leaves no change behind", () => {
  const office = officeOf();
  office.edit("s1", "C:/Work/shop/a.js");
  delete office.agents[VERA];
  assert.deepEqual(office.read.summaries(), {});
  assert.deepEqual(office.read.filesOf(VERA), []);
  assert.equal(office.book.sessions().length, 0);
});

test("what was changed before a restart is read back from the transcript, once and without repeating", () => {
  const line = (record) => JSON.stringify({ sessionId: "s1", cwd: "/repo", ...record });
  const resultLine = (id, path, extra = {}) => line({
    type: "user", timestamp: new Date(NOW - MINUTE).toISOString(), toolUseResult: { filePath: path, structuredPatch: PATCH },
    message: { content: [{ type: "tool_result", tool_use_id: id, content: "ok", ...extra }] },
  });
  const callLine = (id, path) => line({ type: "assistant", message: { content: [{ type: "tool_use", id, name: "Edit", input: { file_path: path, old_string: "old", new_string: "new" } }] } });
  const transcripts = { "s1.jsonl": [callLine("t1", "/repo/a.js"), resultLine("t1", "/repo/a.js"), callLine("t2", "/repo/b.js"), resultLine("t2", "/repo/b.js"), callLine("t3", "/repo/c.js"), resultLine("t3", "/repo/c.js", { is_error: true }), "{ broken"] };
  const office = officeOf({ agents: { [VERA]: { transcriptPath: "s1.jsonl", startedAt: NOW - 120 * MINUTE } }, transcripts });
  office.edit("s1", "/repo/b.js", { id: "t2", cwd: "/repo" });
  assert.deepEqual(office.read.filesOf(VERA).map(({ path, changes }) => [path, changes.length]), [["b.js", 1], ["a.js", 1]]);
});

test("a transcript line without the tool's result tells a new file from one written over, whose lines nobody knows", () => {
  const written = (id, path, sentence) => [
    JSON.stringify({ sessionId: "s1", cwd: "/repo", message: { content: [{ type: "tool_use", id, name: "Write", input: { file_path: path, content: "one\ntwo\n" } }] } }),
    JSON.stringify({ sessionId: "s1", cwd: "/repo", message: { content: [{ type: "tool_result", tool_use_id: id, content: sentence }] } }),
  ];
  const changes = claudeTranscriptChanges([...written("t1", "/repo/a.js", "File created successfully at: /repo/a.js"), ...written("t2", "/repo/b.js", "The file /repo/b.js has been updated successfully.")], { now: NOW });
  assert.deepEqual(changes.map(({ path, isNew, added, isClipped, hunks }) => [path, isNew, added, isClipped, hunks.length]), [["a.js", true, 2, false, 1], ["b.js", false, 0, true, 0]]);
});

test("a folder the agent moved into does not shorten the path: it reads from the project's root", () => {
  const { change } = claudeFileChangeOf(editOf({ cwd: "C:\\Work\\shop\\src" }), { now: NOW, root: "c:/work/shop" });
  assert.equal(change.path, "src/cart.js");
});

test("a diff that opens in the middle of a private key masks what comes before its end", () => {
  const lines = [" MIIabc", "-MIIdef", "+MIIghi", " -----END PRIVATE KEY-----", "+after"];
  const { change } = claudeFileChangeOf(editOf({ tool_response: { filePath: "/repo/id", structuredPatch: [{ oldStart: 4, newStart: 4, lines }] } }), { now: NOW });
  assert.deepEqual(change.hunks[0].lines, [" [redacted]", "-[redacted]", "+[redacted]", " [redacted]", "+after"]);
});

test("the paired page reads counts on the state and lines on their own route", async () => {
  const { server } = createOffice({ webDir: "/nonexistent", secretFile: processWideSecretFile() });
  const base = await listenOnFetchablePort(server);
  try {
    const { get } = await pairBrowser(base);
    await postActivity(base, "/events/claude", { session_id: "s1", hook_event_name: "SessionStart", cwd: "/home/dev/shop", office: { repoRoot: "/home/dev/shop", team: [] } });
    const edit = { cwd: "/home/dev/shop/src", tool_response: { filePath: "/home/dev/shop/src/cart.js", structuredPatch: PATCH } };
    await postActivity(base, "/events/claude", editOf(edit));
    await postActivity(base, "/events/claude", editOf({ ...edit, session_id: "s2", tool_use_id: "t2" }));

    const state = await (await get("/api/state")).json();
    assert.deepEqual([state.changes[VERA].files, state.changes[VERA].added, state.changes[VERA].conflicts[0].withAgentKeys], [1, 2, [OTTO]]);
    assert.doesNotMatch(JSON.stringify(state.changes), /home|more/);
    const { files } = await (await get(`/api/agents/changes?key=${encodeURIComponent(VERA)}`)).json();
    assert.deepEqual(files.map(({ path, changes }) => [path, changes[0].hunks[0].lines]), [["src/cart.js", PATCH[0].lines]]);
    assert.doesNotMatch(JSON.stringify(files), /home/);
    assert.deepEqual(await (await get("/api/agents/changes?key=claude:nobody")).json(), { files: [] });
    assert.equal((await fetch(`${base}/api/agents/changes?key=${encodeURIComponent(VERA)}`)).status, 401);
  } finally { server.closeAllConnections(); server.close(); }
});
