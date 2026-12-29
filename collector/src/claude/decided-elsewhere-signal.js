import { agentKeyOf, mainAgentKey } from "../office/domain/agent-key.js";
import { PLAN_TOOL } from "../shared/claude/tool-names.js";
import { toolInputKeyOf } from "../shared/claude/tool-input-key.js";
import { DECIDED_ELSEWHERE } from "../shared/control/decided-elsewhere-kinds.js";
import { claudeActorOf } from "./claude-event.js";

const TURN_ENDS = new Set(["Stop", "SubagentStop", "UserPromptSubmit"]);
const TOOL_ENDS = new Set(["PostToolUse", "PostToolUseFailure"]);
const PERMISSION_EVENT = "PermissionRequest";
const SESSION_END = "SessionEnd";

/** The signal in a Claude Code hook that tells which held requests were already decided in the terminal, if any. */
export function decidedElsewhereSignalOf(payload) {
  if (!payload || typeof payload !== "object" || !payload.session_id) return null;
  const actor = claudeActorOf(payload);
  const agentKey = agentKeyOf(actor);
  const event = payload.hook_event_name;
  if (TOOL_ENDS.has(event)) return { kind: DECIDED_ELSEWHERE.TOOL_FINISHED, agentKey, toolName: payload.tool_name, inputKey: toolInputKeyOf(payload.tool_input) };
  if (TURN_ENDS.has(event)) return { kind: DECIDED_ELSEWHERE.TURN_ENDED, agentKey };
  if (event === SESSION_END) return { kind: DECIDED_ELSEWHERE.SESSION_ENDED, sessionKey: mainAgentKey(actor.source, actor.sessionId) };
  if (event === PERMISSION_EVENT && payload.tool_name === PLAN_TOOL) return { kind: DECIDED_ELSEWHERE.PLAN_ASKED_AGAIN, agentKey };
  return null;
}
