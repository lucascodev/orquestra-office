export const KNOWN_STATUSES = new Set(["working", "reviewing", "needs_you", "waiting", "break", "blocked", "idle"]);
export const NEEDS_YOU_STATUS = "needs_you";
const WORKING_STATUSES = new Set(["working", "reviewing"]);
const SCREEN_LIT_STATUSES = new Set(["working", "reviewing", "needs_you", "waiting"]);

export const statusOf = (agent) => (KNOWN_STATUSES.has(agent.status) ? agent.status : "idle");
export const isWorking = (agent) => WORKING_STATUSES.has(agent.status);
export const isScreenLit = (agent) => SCREEN_LIT_STATUSES.has(agent.status);
