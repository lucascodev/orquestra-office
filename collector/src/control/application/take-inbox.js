import { mainAgentKey } from "../../office/domain/agent-key.js";

const SESSION_ID = /^[\w-]{1,128}$/;
const CLAUDE = "claude";

// The mod in a running session asks for its queued messages; asking is also how the office knows the mod is there.
export function createTakeInbox({ outbox, presence }) {
  return function takeInbox(sessionId) {
    if (typeof sessionId !== "string" || !SESSION_ID.test(sessionId)) return null;
    const agentKey = mainAgentKey(CLAUDE, sessionId);
    presence.see(agentKey);
    return outbox.take(agentKey);
  };
}
