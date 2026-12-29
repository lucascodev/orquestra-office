const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;
const BREAK_TO_IDLE_MS = 10 * MINUTE_MS;
const ENDED_SUBAGENT_TTL_MS = 15 * MINUTE_MS;
const ENDED_SESSION_TTL_MS = 30 * MINUTE_MS;
const SILENT_SESSION_TTL_MS = 6 * HOUR_MS;
const QUIET_PROJECT_TTL_MS = 30 * DAY_MS;
const QUIET_SUBAGENT_MS = 30 * MINUTE_MS;
const STALLED_SESSION_MS = 30 * MINUTE_MS;
const BACK_AFTER_END_MS = 5_000;
const NEEDS_YOU_STATUS = "needs_you";
const BUSY_STATUSES = new Set(["working", "reviewing"]);

export function hasAgentExpired(agent, now) {
  const quietMs = now - agent.updatedAt;
  const endedMs = agent.endedAt ? now - agent.endedAt : null;
  return (
    (agent.kind === "subagent" && endedMs !== null && endedMs > ENDED_SUBAGENT_TTL_MS) ||
    (agent.kind === "main" && endedMs !== null && endedMs > ENDED_SESSION_TTL_MS) ||
    quietMs > SILENT_SESSION_TTL_MS
  );
}

// Nothing tells the office that a subagent was interrupted, so a long silence is taken as its end. One that waits for
// you stays: silence is what waiting looks like.
export function hasSubagentGoneQuiet(agent, now) {
  return agent.kind === "subagent" && !agent.endedAt && agent.status !== NEEDS_YOU_STATUS && now - agent.updatedAt > QUIET_SUBAGENT_MS;
}

// A session killed in the middle of a turn never says it stopped: after a long silence it is no longer taken as busy.
export function hasSessionStalled(agent, now) {
  return agent.kind === "main" && !agent.endedAt && BUSY_STATUSES.has(agent.status) && now - agent.updatedAt > STALLED_SESSION_MS;
}

// Hooks run in the background and can land a moment after the end they came before: only what comes later is new work.
export function isBackAfterEnd(agent, at) {
  return Boolean(agent.endedAt) && at - agent.endedAt > BACK_AFTER_END_MS;
}

export function isBreakOver(agent, now) {
  return agent.status === "break" && now - agent.updatedAt > BREAK_TO_IDLE_MS;
}

export function isRoomAbandoned(project, now) {
  return Object.keys(project.agents).length === 0 && now - project.updatedAt > QUIET_PROJECT_TTL_MS;
}
