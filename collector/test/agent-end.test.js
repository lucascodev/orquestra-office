import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizeClaudeEvent } from "../src/claude/claude-event.js";
import { claudeHistoryEntry } from "../src/claude/claude-history-entry.js";
import { createSessionHistory } from "../src/history/session-history.js";
import { createRecordActivity } from "../src/office/application/record-activity.js";
import { AGENT_ACTION } from "../src/office/domain/agent-actions.js";
import { createOfficeStore } from "../src/office/domain/office-store.js";

const MINUTE = 60_000;
const STARTED_AT = Date.UTC(2026, 0, 10, 12, 0);
const QUIET_SUBAGENT_MS = 30 * MINUTE;
const STALLED_SESSION_MS = 30 * MINUTE;
const ENDED_SUBAGENT_TTL_MS = 15 * MINUTE;
const BACK_AFTER_END_MS = 5_000;
const MAIN = "claude:s1";
const SUB = "claude:s1:a1";

function office() {
  const store = createOfficeStore();
  const activity = createRecordActivity({ store, history: createSessionHistory() });
  const send = (hook, extra = {}, at = STARTED_AT) => {
    const payload = { session_id: "s1", cwd: "/repo", hook_event_name: hook, ...extra };
    activity.record(normalizeClaudeEvent(payload, at), claudeHistoryEntry(payload, at));
  };
  return { store, send, agent: (key) => store.findAgent(key) };
}

const sub = (extra = {}) => ({ agent_id: "a1", agent_type: "tech-lead", ...extra });
const readBy = (who, toolUseId) => ({ ...who, tool_name: "Read", tool_use_id: toolUseId, tool_input: { file_path: "/repo/a.js" } });
const agentCall = (toolUseId, subagentType) => ({ tool_name: "Agent", tool_use_id: toolUseId, tool_input: { subagent_type: subagentType, description: "Read the docs", prompt: "p" } });
const deliveredActionsOf = (agent) => agent.log.filter((entry) => entry.actionId === AGENT_ACTION.TASK_DELIVERED);

test("a subagent that sends no end of its own leaves when the call that waited for it comes back", () => {
  const { send, agent } = office();
  const reader = { agent_id: "a1", agent_type: "web-fetch" };
  send("PreToolUse", agentCall("t1", "web-fetch"));
  send("PreToolUse", { ...reader, tool_name: "WebFetch", tool_use_id: "w1", tool_input: { url: "https://example.com" } });
  send("PostToolUse", { ...reader, tool_name: "WebFetch", tool_use_id: "w1", tool_input: { url: "https://example.com" } });
  assert.equal(agent(SUB).endedAt, null);

  send("PostToolUse", { ...agentCall("t1", "web-fetch"), tool_response: { status: "completed", agentId: "a1", content: [] } }, STARTED_AT + MINUTE);

  assert.equal(agent(SUB).endedAt, STARTED_AT + MINUTE);
  assert.equal(agent(SUB).actionId, AGENT_ACTION.TASK_DELIVERED);
  assert.equal(agent(MAIN).endedAt, null);
});

test("a subagent sent to the background stays when its call comes back at once", () => {
  const { send, agent } = office();
  send("PreToolUse", agentCall("t1", "tech-lead"));
  send("SubagentStart", sub());
  send("PostToolUse", { ...agentCall("t1", "tech-lead"), tool_response: { isAsync: true, status: "async_launched", agentId: "a1" } });
  assert.equal(agent(SUB).endedAt, null);
});

test("an end that arrives twice is told once", () => {
  const { send, agent } = office();
  send("PreToolUse", agentCall("t1", "tech-lead"));
  send("SubagentStart", sub());
  send("SubagentStop", sub(), STARTED_AT + MINUTE);
  send("PostToolUse", { ...agentCall("t1", "tech-lead"), tool_response: { status: "completed", agentId: "a1" } }, STARTED_AT + MINUTE + 1);

  assert.equal(agent(SUB).endedAt, STARTED_AT + MINUTE);
  assert.equal(deliveredActionsOf(agent(SUB)).length, 1);
});

test("a subagent its coordinator wakes up after it delivered is back in the office", () => {
  const { store, send, agent } = office();
  send("SubagentStart", sub());
  send("SubagentStop", sub(), STARTED_AT + MINUTE);
  send("PreToolUse", readBy(sub(), "r1"), STARTED_AT + 2 * MINUTE);

  assert.equal(agent(SUB).endedAt, null);
  assert.equal(agent(SUB).status, "reviewing");
  store.sweep(STARTED_AT + MINUTE + ENDED_SUBAGENT_TTL_MS + 1);
  assert.notEqual(agent(SUB), null);
});

test("a hook that lands a moment after the end does not bring the agent back", () => {
  const { send, agent } = office();
  send("SubagentStart", sub());
  send("SubagentStop", sub(), STARTED_AT + MINUTE);
  send("PreToolUse", readBy(sub(), "r1"), STARTED_AT + MINUTE + BACK_AFTER_END_MS);
  assert.equal(agent(SUB).endedAt, STARTED_AT + MINUTE);
});

test("a tool's end that arrives after the subagent delivered does not bring it back", () => {
  const { send, agent } = office();
  send("SubagentStart", sub());
  send("PreToolUse", readBy(sub(), "r1"));
  send("SubagentStop", sub(), STARTED_AT + MINUTE);
  send("PostToolUseFailure", { ...readBy(sub(), "r1"), error: "cancelled" }, STARTED_AT + 2 * MINUTE);
  assert.equal(agent(SUB).endedAt, STARTED_AT + MINUTE);
});

test("a session that closed and is resumed is back in the office", () => {
  const { send, agent } = office();
  send("SessionStart");
  send("SessionEnd", { reason: "other" }, STARTED_AT + MINUTE);
  assert.equal(agent(MAIN).endedAt, STARTED_AT + MINUTE);
  send("SessionStart", { source: "resume" }, STARTED_AT + 2 * MINUTE);
  assert.equal(agent(MAIN).endedAt, null);
});

test("a subagent silent for more than 30 minutes is taken as gone, since nothing tells the office it was interrupted", () => {
  const { store, send, agent } = office();
  send("SubagentStart", sub());
  send("PreToolUse", readBy(sub(), "r1"));

  store.sweep(STARTED_AT + QUIET_SUBAGENT_MS);
  assert.equal(agent(SUB).endedAt, null);
  store.sweep(STARTED_AT + QUIET_SUBAGENT_MS + 1);
  assert.equal(agent(SUB).endedAt, STARTED_AT + QUIET_SUBAGENT_MS + 1);
  assert.equal(agent(SUB).status, "idle");

  store.sweep(STARTED_AT + QUIET_SUBAGENT_MS + ENDED_SUBAGENT_TTL_MS + 2);
  assert.equal(agent(SUB), null);
});

test("a silent subagent that waits for you stays", () => {
  const { store, send, agent } = office();
  send("SubagentStart", sub());
  send("PermissionRequest", { ...sub(), tool_name: "Bash", tool_input: { command: "npm test" } });
  store.sweep(STARTED_AT + QUIET_SUBAGENT_MS + 1);
  assert.equal(agent(SUB).endedAt, null);
  assert.equal(agent(SUB).status, "needs_you");
});

test("a session silent in the middle of a turn for more than 30 minutes is no longer taken as busy, and stays in the office", () => {
  const { store, send, agent } = office();
  send("UserPromptSubmit", { prompt: "go" });

  store.sweep(STARTED_AT + STALLED_SESSION_MS);
  assert.equal(agent(MAIN).status, "working");
  store.sweep(STARTED_AT + STALLED_SESSION_MS + 1);
  assert.equal(agent(MAIN).status, "idle");
  assert.equal(agent(MAIN).endedAt, null);
});

test("a silent session whose subagent still works keeps its status", () => {
  const { store, send, agent } = office();
  send("UserPromptSubmit", { prompt: "go" });
  send("SubagentStart", sub(), STARTED_AT + STALLED_SESSION_MS);
  store.sweep(STARTED_AT + STALLED_SESSION_MS + 1);
  assert.equal(agent(MAIN).status, "working");
});
