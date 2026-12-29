import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { claudeTranscriptHistory } from "../src/claude/claude-transcript-history.js";
import { createSessionHistory } from "../src/history/session-history.js";
import { createAgentHistory } from "../src/office/application/agent-history.js";
import { createTranscriptFile } from "../src/transcripts/infra/transcript-file.js";

const at = (second) => `2026-12-14T10:00:${String(second).padStart(2, "0")}.000Z`;
const line = (record) => JSON.stringify({ sessionId: "s1", cwd: "/repo", ...record });
const TRANSCRIPT = [
  line({ type: "user", timestamp: at(1), message: { role: "user", content: "rode os testes" } }),
  line({ type: "user", timestamp: at(1), isMeta: true, message: { role: "user", content: "<system-reminder>x</system-reminder>" } }),
  line({ type: "assistant", timestamp: at(2), message: { content: [{ type: "text", text: "Rodo os testes." }, { type: "tool_use", id: "t1", name: "Bash", input: { command: "npm test", description: "Run tests" } }] } }),
  line({ type: "user", timestamp: at(5), toolUseResult: { stdout: "ok 12\nAPI_TOKEN=abc", stderr: "", exitCode: 0 }, message: { role: "user", content: [{ type: "tool_result", tool_use_id: "t1", content: "ok" }] } }),
  line({ type: "assistant", timestamp: at(6), message: { content: [{ type: "tool_use", id: "t2", name: "Read", input: { file_path: "/repo/missing.js" } }] } }),
  line({ type: "user", timestamp: at(7), message: { role: "user", content: [{ type: "tool_result", tool_use_id: "t2", is_error: true, content: "File does not exist." }] } }),
  line({ type: "assistant", timestamp: at(8), message: { content: [{ type: "text", text: "Os testes passaram." }] } }),
  "{ broken",
];

test("a transcript reads again as the history the hooks would have made: prompts, words, tools and how they ended", () => {
  const entries = claudeTranscriptHistory(TRANSCRIPT);
  assert.deepEqual(entries.map((entry) => [entry.kind, entry.text ?? entry.toolName]), [
    ["prompt", "rode os testes"], ["narration", "Rodo os testes."], ["tool", "Bash"], ["tool", "Read"], ["reply", "Os testes passaram."],
  ]);
  const [, , bash, read] = entries;
  assert.deepEqual([bash.result, bash.exitCode, bash.subject, bash.at], ["ok", 0, "Run tests", Date.parse(at(2))]);
  assert.ok(bash.output.endsWith("API_TOKEN=[redacted]"));
  assert.deepEqual([read.result, read.output], ["failed", "File does not exist."]);
});

test("an agent with no history in memory gets it from its transcript once, and one with no transcript stays empty", (t) => {
  const root = mkdtempSync(join(tmpdir(), "transcript-history-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  writeFileSync(join(root, "s1.jsonl"), TRANSCRIPT.join("\n"));
  const history = createSessionHistory();
  const agents = { "claude:s1": { transcriptPath: "s1.jsonl" }, "claude:s2": {} };
  let reads = 0;
  const readTranscript = createTranscriptFile({ rootDir: root });
  const historyOf = createAgentHistory({
    history, findAgent: (key) => agents[key] ?? null, entriesFromTranscript: claudeTranscriptHistory,
    readTranscript: (path) => { reads += 1; return readTranscript(path); },
  });
  assert.equal(historyOf("claude:s1").length, 5);
  assert.equal(historyOf("claude:s1").length, 5);
  assert.equal(reads, 1);
  assert.deepEqual(historyOf("claude:s2"), []);
  assert.deepEqual(historyOf("claude:nobody"), []);
});

test("an agent older than the office gets what the office missed before its first kept entry, once", () => {
  const history = createSessionHistory();
  history.add("claude:s1", { at: Date.parse(at(6)), kind: "tool", toolName: "Read", detail: "", toolUseId: "t2" });
  let reads = 0;
  const historyOf = createAgentHistory({
    history, startedAt: Date.parse(at(5)), entriesFromTranscript: claudeTranscriptHistory,
    findAgent: () => ({ transcriptPath: "s1.jsonl", startedAt: Date.parse(at(0)) }),
    readTranscript: () => { reads += 1; return TRANSCRIPT; },
  });
  assert.deepEqual(historyOf("claude:s1").map((entry) => entry.text ?? entry.toolName), ["rode os testes", "Rodo os testes.", "Bash", "Read"]);
  historyOf("claude:s1");
  assert.equal(reads, 1);
});

test("an agent that started after the office has nothing to read back", () => {
  const history = createSessionHistory();
  history.add("claude:s1", { at: 10, kind: "tool", toolName: "Read", detail: "" });
  const historyOf = createAgentHistory({
    history, startedAt: 5, entriesFromTranscript: () => { throw new Error("not read"); },
    findAgent: () => ({ transcriptPath: "s1.jsonl", startedAt: 8 }), readTranscript: () => [],
  });
  assert.equal(historyOf("claude:s1").length, 1);
});

test("a transcript that cannot be read gives no lines", () => {
  assert.deepEqual(createTranscriptFile({ rootDir: tmpdir() })("nope/missing.jsonl"), []);
  assert.deepEqual(createTranscriptFile({ rootDir: null })("x.jsonl"), []);
});
