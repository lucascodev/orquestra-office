import { DECIDED_ELSEWHERE } from "../../shared/control/decided-elsewhere-kinds.js";

const isSameSession = (agentKey, sessionKey) => agentKey === sessionKey || agentKey.startsWith(`${sessionKey}:`);

/**
 * The test for the held requests a signal settles. Claude Code keeps the hook that holds a request running until its own
 * timeout even after you decide in the terminal, so the office learns it from what the agent does next. A tool call is
 * told apart by its tool and the fingerprint of its input, since the permission hook carries no id of the call.
 */
export function settledBy(signal) {
  switch (signal?.kind) {
    case DECIDED_ELSEWHERE.TOOL_FINISHED:
      return (request, tags) => request.agentKey === signal.agentKey && tags.toolName === signal.toolName && tags.inputKey === signal.inputKey;
    case DECIDED_ELSEWHERE.TURN_ENDED:
      return (request) => request.agentKey === signal.agentKey;
    case DECIDED_ELSEWHERE.SESSION_ENDED:
      return (request) => isSameSession(request.agentKey, signal.sessionKey);
    case DECIDED_ELSEWHERE.PLAN_ASKED_AGAIN:
      return (request, tags) => request.agentKey === signal.agentKey && tags.isPlan === true;
    default:
      return null;
  }
}
