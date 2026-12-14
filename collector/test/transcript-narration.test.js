import { test } from "node:test";
import assert from "node:assert/strict";
import { appendFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { claudeNarrationOf, claudeTranscriptPathOf } from "../src/claude/claude-transcript.js";
import { createClaudeNarrationSource } from "../src/claude/claude-narration-source.js";
import { createSessionHistory } from "../src/history/session-history.js";
import { createRecordActivity } from "../src/office/application/record-activity.js";
import { createOfficeStore } from "../src/office/domain/office-store.js";
import { normalizeClaudeEvent } from "../src/claude/claude-event.js";
import { claudeHistoryEntry } from "../src/claude/claude-history-entry.js";
import { createTranscriptTail } from "../src/transcripts/infra/transcript-tail.js";

const SESSION_FILE = "C:\\Users\\dev\\.claude\\projects\\C--repo\\s1.jsonl";
const assistantLine = (text, timestamp = "2026-12-14T01:00:00.000Z") =>
  JSON.stringify({ type: "assistant", timestamp, message: { content: [{ type: "thinking", thinking: "hm" }, { type: "text", text }, { type: "tool_use", name: "Bash" }] } });

test("a session's transcript is found below Claude Code's projects folder, and a subagent's next to it", () => {
  assert.equal(claudeTranscriptPathOf({ transcript_path: SESSION_FILE }), "C--repo/s1.jsonl");
  assert.equal(claudeTranscriptPathOf({ transcript_path: SESSION_FILE, agent_id: "a87a" }), "C--repo/s1/subagents/agent-a87a.jsonl");
  assert.equal(claudeTranscriptPathOf({ transcript_path: "/home/dev/.claude/projects/-home-dev-repo/s1.jsonl" }), "-home-dev-repo/s1.jsonl");
});

test("a transcript outside the projects folder, climbing out of it or not a transcript is never read", () => {
  for (const transcript_path of ["/etc/passwd", "/home/dev/.claude/projects/../../.ssh/id.jsonl", "/home/dev/.claude/projects/x/secret.txt", undefined]) {
    assert.equal(claudeTranscriptPathOf({ transcript_path }), null, String(transcript_path));
  }
  assert.equal(claudeTranscriptPathOf({ transcript_path: SESSION_FILE, agent_id: "../x" }), null);
});

test("only what the agent wrote to the user is narration: no thinking, no tools, no user lines, no broken lines", () => {
  const lines = [assistantLine("Vou rodar os testes."), JSON.stringify({ type: "user", message: { content: "oi" } }), "{\"type\":\"assis", assistantLine("   ")];
  assert.deepEqual(claudeNarrationOf(lines, 1), [{ at: Date.parse("2026-12-14T01:00:00.000Z"), kind: "narration", text: "Vou rodar os testes.", detail: "" }]);
});

test("narration masks the secrets the agent quoted", () => {
  assert.equal(claudeNarrationOf([assistantLine("usei API_TOKEN=abc123")], 1)[0].text, "usei API_TOKEN=[redacted]");
});

function withTranscripts(run) {
  const root = mkdtempSync(join(tmpdir(), "office-transcripts-"));
  try {
    mkdirSync(join(root, "C--repo"));
    return run(root);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

test("the tail gives only the whole lines added since the last read", () => {
  withTranscripts((root) => {
    const file = join(root, "C--repo", "s1.jsonl");
    writeFileSync(file, "one\ntwo\n");
    const tail = createTranscriptTail({ rootDir: root });
    assert.deepEqual(tail.newLinesOf("C--repo/s1.jsonl"), ["one", "two"]);
    appendFileSync(file, "three\nfou");
    assert.deepEqual(tail.newLinesOf("C--repo/s1.jsonl"), ["three"]);
    appendFileSync(file, "r\n");
    assert.deepEqual(tail.newLinesOf("C--repo/s1.jsonl"), ["four"]);
    assert.deepEqual(tail.newLinesOf("C--repo/missing.jsonl"), []);
  });
});

test("the agent's words land between its tools, and its last words show once, as the reply", () => {
  withTranscripts((root) => {
    const file = join(root, "C--repo", "s1.jsonl");
    writeFileSync(file, "");
    const store = createOfficeStore();
    const history = createSessionHistory();
    const activity = createRecordActivity({ store, history });
    const narrationOf = createClaudeNarrationSource({ readNewLines: createTranscriptTail({ rootDir: root }).newLinesOf });
    const send = (hook, extra = {}) => {
      const payload = { session_id: "s1", cwd: "/repo", transcript_path: SESSION_FILE, hook_event_name: hook, ...extra };
      activity.record(normalizeClaudeEvent(payload, 1), claudeHistoryEntry(payload, 1), narrationOf(payload));
    };
    appendFileSync(file, `${assistantLine("Primeiro leio o plano.")}\n`);
    send("PreToolUse", { tool_name: "Read", tool_use_id: "r1", tool_input: { file_path: "/repo/plan.md" } });
    appendFileSync(file, `${assistantLine("Pronto, o plano está certo.")}\n`);
    send("Stop", { last_assistant_message: "Pronto, o plano está certo." });
    assert.deepEqual(history.of("claude:s1").map((entry) => [entry.kind, entry.text ?? entry.toolName]), [
      ["narration", "Primeiro leio o plano."], ["tool", "Read"], ["reply", "Pronto, o plano está certo."],
    ]);
  });
});

test("the images you sent with a prompt show in that prompt, whether the transcript line comes before or after its hook", async () => {
  const { createSessionImages } = await import("../src/history/session-images.js");
  withTranscripts((root) => {
    const file = join(root, "C--repo", "s1.jsonl");
    writeFileSync(file, "");
    const history = createSessionHistory();
    let next = 0;
    const images = createSessionImages({ newId: () => `img-${(next += 1)}` });
    const activity = createRecordActivity({ store: createOfficeStore(), history, images });
    const narrationOf = createClaudeNarrationSource({ readNewLines: createTranscriptTail({ rootDir: root }).newLinesOf });
    const send = (hook, extra = {}) => {
      const payload = { session_id: "s1", cwd: "/repo", transcript_path: SESSION_FILE, hook_event_name: hook, ...extra };
      activity.record(normalizeClaudeEvent(payload, 1), claudeHistoryEntry(payload, 1), narrationOf(payload));
    };
    const userLine = (text) => JSON.stringify({ type: "user", message: { role: "user", content: [
      { type: "text", text }, { type: "image", source: { type: "base64", media_type: "image/png", data: "iVBORw0KGgo=" } },
      { type: "image", source: { type: "base64", media_type: "image/svg+xml", data: "PHN2Zz4=" } },
    ] } });

    appendFileSync(file, `${userLine("[Image #1] veja o erro")}\n`);
    send("UserPromptSubmit", { prompt: "[Image #1] veja o erro" });
    send("UserPromptSubmit", { prompt: "[Image #2] e agora?" });
    appendFileSync(file, `${userLine("[Image #2] e agora?")}\n`);
    send("PreToolUse", { tool_name: "Read", tool_use_id: "r1", tool_input: { file_path: "/repo/a.js" } });

    const prompts = history.of("claude:s1").filter((entry) => entry.kind === "prompt");
    assert.deepEqual(prompts.map((entry) => entry.images), [["img-1"], ["img-2"]]);
    assert.deepEqual(images.get("img-1"), { mediaType: "image/png", data: "iVBORw0KGgo=" });
    assert.equal(images.get("missing"), null);
  });
});

test("a screenshot or an image a tool read shows in the entry of that call, and a huge one stays in the transcript", async () => {
  const { createSessionImages } = await import("../src/history/session-images.js");
  withTranscripts((root) => {
    const file = join(root, "C--repo", "s1.jsonl");
    writeFileSync(file, "");
    const history = createSessionHistory();
    let next = 0;
    const images = createSessionImages({ newId: () => `img-${(next += 1)}` });
    const activity = createRecordActivity({ store: createOfficeStore(), history, images });
    const narrationOf = createClaudeNarrationSource({ readNewLines: createTranscriptTail({ rootDir: root }).newLinesOf });
    const send = (hook, extra = {}) => {
      const payload = { session_id: "s1", cwd: "/repo", transcript_path: SESSION_FILE, hook_event_name: hook, ...extra };
      activity.record(normalizeClaudeEvent(payload, 1), claudeHistoryEntry(payload, 1), narrationOf(payload));
    };
    const resultLine = (toolUseId, data) => JSON.stringify({ type: "user", message: { role: "user", content: [
      { type: "tool_result", tool_use_id: toolUseId, content: [{ type: "image", source: { type: "base64", media_type: "image/png", data } }] },
    ] } });

    send("PreToolUse", { tool_name: "mcp__playwright__browser_take_screenshot", tool_use_id: "shot", tool_input: {} });
    send("PreToolUse", { tool_name: "Read", tool_use_id: "big", tool_input: { file_path: "/repo/huge.png" } });
    appendFileSync(file, `${resultLine("shot", "iVBORw0KGgo=")}\n${resultLine("big", "A".repeat(3 * 1024 * 1024))}\n`);
    send("PostToolUse", { tool_name: "Read", tool_use_id: "big", tool_input: {}, tool_response: {} });

    const [shot, big] = history.of("claude:s1");
    assert.deepEqual([shot.images, big.images], [["img-1"], undefined]);
    assert.deepEqual(images.get("img-1"), { mediaType: "image/png", data: "iVBORw0KGgo=" });
  });
});

test("what the agent wrote goes in at its own time, before a tool that came after it but was recorded first", () => {
  const history = createSessionHistory();
  history.add("claude:s1", { at: 10, kind: "tool", toolName: "Bash", detail: "" });
  history.add("claude:s1", { at: 30, kind: "tool", toolName: "Read", detail: "" });
  history.addInOrder("claude:s1", { at: 20, kind: "narration", text: "Leio o arquivo.", detail: "" });
  history.addInOrder("claude:s1", { at: 40, kind: "narration", text: "Pronto.", detail: "" });
  assert.deepEqual(history.of("claude:s1").map((entry) => entry.text ?? entry.toolName), ["Bash", "Leio o arquivo.", "Read", "Pronto."]);
});

test("the images keep under a memory ceiling, dropping the oldest first", async () => {
  const { createSessionImages } = await import("../src/history/session-images.js");
  let next = 0;
  const images = createSessionImages({ newId: () => `img-${(next += 1)}` });
  const big = "A".repeat(40 * 1024 * 1024);
  ["one", "two", "three"].forEach(() => images.add({ mediaType: "image/png", data: big }));
  assert.equal(images.get("img-1"), null);
  assert.notEqual(images.get("img-3"), null);
});
