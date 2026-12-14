import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizeClaudeEvent } from "../src/claude/claude-event.js";
import { claudeHistoryEntry } from "../src/claude/claude-history-entry.js";
import { createSessionHistory } from "../src/history/session-history.js";
import { createRecordActivity } from "../src/office/application/record-activity.js";
import { createOfficeStore } from "../src/office/domain/office-store.js";
import { savedOfficeStateOf } from "../src/office/domain/saved-office-state.js";
import { subagentRoleOf } from "../src/office/domain/subagent-role.js";

const TEAM = ["product-owner", "test-engineer", "frontend-engineer"];
const PROMPT = "Você é o **test-engineer** do Orquestra. Monte os roteiros.";

function office() {
  const store = createOfficeStore();
  const history = createSessionHistory();
  const activity = createRecordActivity({ store, history });
  const send = (hook, extra = {}, at = 1000) => {
    const payload = { session_id: "s1", cwd: "/repo", hook_event_name: hook, ...extra };
    activity.record(normalizeClaudeEvent(payload, at), claudeHistoryEntry(payload, at));
  };
  const agent = (key) => store.findAgent(key);
  return { store, history, send, agent };
}

const agentCall = (toolUseId, input) => ({ tool_name: "Agent", tool_use_id: toolUseId, tool_input: { subagent_type: "general-purpose", ...input } });
const launchedResponse = (agentId) => ({ isAsync: true, status: "async_launched", agentId });

test("a team role named in the task's description becomes the subagent's label", () => {
  assert.equal(subagentRoleOf({ agentType: "general-purpose", description: "ORQ-016 test-engineer T096", prompt: "" }, TEAM), "test-engineer");
});

test("the role named first wins when the description names two", () => {
  assert.equal(subagentRoleOf({ agentType: "general-purpose", description: "frontend-engineer revisa o test-engineer" }, TEAM), "frontend-engineer");
});

test("without a team, a role marked at the start of the prompt is used", () => {
  assert.equal(subagentRoleOf({ agentType: "general-purpose", description: "ORQ-203 spec", prompt: "Você é o **product-owner** do app." }, []), "product-owner");
  assert.equal(subagentRoleOf({ agentType: "general-purpose", description: "x", prompt: "You are a helpful assistant." }, []), null);
});

test("without a team nor a marked prompt, a role-shaped name in the description is used", () => {
  assert.equal(subagentRoleOf({ agentType: "general-purpose", description: "ORQ-203 software-architect plan", prompt: "Leia o plano." }, []), "software-architect");
  assert.equal(subagentRoleOf({ agentType: "general-purpose", description: "ORQ-203 plano", prompt: "" }, []), null);
});

test("a custom agent type already is the role", () => {
  assert.equal(subagentRoleOf({ agentType: "code-reviewer", description: "test-engineer" }, TEAM), "code-reviewer");
});

test("a background subagent takes its role and task from the call whose result names it", () => {
  const { send, agent, history } = office();
  send("SessionStart", { office: { team: TEAM } });
  send("PreToolUse", agentCall("t1", { description: "ORQ-016 test-engineer T096", prompt: PROMPT }));
  send("SubagentStart", { agent_id: "a1", agent_type: "general-purpose" });
  send("PreToolUse", agentCall("t2", { description: "ORQ-016 frontend-engineer T100", prompt: "p2" }));
  send("SubagentStart", { agent_id: "a2", agent_type: "general-purpose" });
  send("PostToolUse", { ...agentCall("t2", { description: "ORQ-016 frontend-engineer T100", prompt: "p2" }), tool_response: launchedResponse("a2") });
  send("PreToolUse", { agent_id: "a1", agent_type: "general-purpose", tool_name: "Read", tool_use_id: "r1", tool_input: { file_path: "/repo/a.js" } });
  send("PostToolUse", { ...agentCall("t1", { description: "ORQ-016 test-engineer T096", prompt: PROMPT }), tool_response: launchedResponse("a1") });

  assert.equal(agent("claude:s1:a1").label, "test-engineer");
  assert.equal(agent("claude:s1:a1").task, "ORQ-016 test-engineer T096");
  assert.equal(agent("claude:s1:a2").label, "frontend-engineer");
  const entries = history.of("claude:s1:a1");
  assert.deepEqual(entries.map((entry) => entry.kind), ["brief", "tool"]);
  assert.deepEqual([entries[0].subject, entries[0].text], ["ORQ-016 test-engineer T096", PROMPT]);
});

test("a foreground subagent is matched when it starts, since its call ends only after it finishes", () => {
  const { send, agent, history } = office();
  send("SessionStart", { office: { team: TEAM } });
  send("PreToolUse", agentCall("t1", { description: "ORQ-203 product-owner spec", prompt: "p" }));
  send("SubagentStart", { agent_id: "a1", agent_type: "general-purpose" });
  assert.equal(agent("claude:s1:a1").label, "product-owner");
  send("PostToolUse", { ...agentCall("t1", { description: "ORQ-203 product-owner spec", prompt: "p" }), tool_response: { agentId: "a1" } });
  assert.equal(history.of("claude:s1:a1").filter((entry) => entry.kind === "brief").length, 1);
});

test("the task stays out of the saved state", () => {
  const { send, store } = office();
  send("PreToolUse", agentCall("t1", { description: "ORQ-1 tarefa secreta", prompt: "p" }));
  send("SubagentStart", { agent_id: "a1", agent_type: "general-purpose" });
  assert.ok(!JSON.stringify(savedOfficeStateOf(store.snapshot())).includes("tarefa secreta"));
});

test("a tool's result lands in its entry, and its failure makes no second entry", () => {
  const { send, history } = office();
  send("PreToolUse", { tool_name: "Bash", tool_use_id: "b1", tool_input: { command: "npm test" } });
  send("PostToolUseFailure", { tool_name: "Bash", tool_use_id: "b1", error: "exit 1" });
  const entries = history.of("claude:s1");
  assert.equal(entries.length, 1);
  assert.deepEqual([entries[0].kind, entries[0].result, entries[0].output], ["tool", "failed", "exit 1"]);
});
