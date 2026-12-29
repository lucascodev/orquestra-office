import { DEFAULT_SUBAGENT_TYPE } from "./delegation-constants.js";

const SESSION_LIMIT = 100;
const PENDING_PER_SESSION_LIMIT = 20;

// Agent calls whose subagent is not known yet. A subagent that starts is matched to the only pending call of its type;
// two calls of the same type wait for their results, which name the agent each one launched.
export function createDelegations() {
  const pendingBySession = new Map();

  const pendingOf = (sessionId) => pendingBySession.get(sessionId) ?? [];

  function keep(sessionId, pending) {
    pendingBySession.delete(sessionId);
    if (pending.length === 0) return;
    pendingBySession.set(sessionId, pending.slice(-PENDING_PER_SESSION_LIMIT));
    if (pendingBySession.size > SESSION_LIMIT) pendingBySession.delete(pendingBySession.keys().next().value);
  }

  function request(sessionId, delegation) {
    const others = pendingOf(sessionId).filter((pending) => pending.toolUseId !== delegation.toolUseId);
    keep(sessionId, [...others, delegation]);
  }

  function settle(sessionId, toolUseId) {
    keep(sessionId, pendingOf(sessionId).filter((pending) => pending.toolUseId !== toolUseId));
  }

  function claim(sessionId, agentType) {
    const matching = pendingOf(sessionId).filter((pending) => (pending.agentType ?? DEFAULT_SUBAGENT_TYPE) === agentType);
    if (matching.length !== 1) return null;
    settle(sessionId, matching[0].toolUseId);
    return matching[0];
  }

  return { request, settle, claim };
}
