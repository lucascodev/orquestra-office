import { test } from "node:test";
import assert from "node:assert/strict";
import { PERMISSION_PROMPT_ARGS, refusalEntryOf, refusalOf, undecidedToolOf } from "../src/claude/permission-prompt.js";
import { ENTRY_TEXT } from "../../collector/src/shared/terminal/entry-text-ids.js";

test("Claude Code is told to ask this process on stdin, which keeps the plan and question tools in the session", () => {
  assert.deepEqual(PERMISSION_PROMPT_ARGS, ["--permission-prompt-tool", "stdio"]);
});

test("an undecided tool is refused through the control response Claude Code waits for, telling the agent why", () => {
  const { type, response } = refusalOf("r1");
  assert.equal(type, "control_response");
  assert.deepEqual([response.subtype, response.request_id, response.response.behavior], ["success", "r1", "deny"]);
  assert.match(response.response.message, /Orquestra Office/);
});

test("the refusal shows in the session as a denied permission for that tool", () => {
  const { entry } = refusalEntryOf({ toolName: "Bash", input: { command: "rm -rf build" } });
  assert.deepEqual([entry.kind, entry.textId, entry.toolName], ["note", ENTRY_TEXT.PERMISSION_DENIED, "Bash"]);
});

test("a control request without an id, or about something else, asks nothing", () => {
  assert.equal(undecidedToolOf({ type: "control_request", request: { subtype: "can_use_tool", tool_name: "Bash" } }), null);
  assert.equal(undecidedToolOf({ type: "control_request", request_id: "r1", request: { subtype: "interrupt" } }), null);
  assert.equal(undecidedToolOf({ type: "assistant" }), null);
});
