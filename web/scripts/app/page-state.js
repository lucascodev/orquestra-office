export const UNPAIRED_MODE = "unpaired";
export const LIVE_MODE = "live";
export const MODES_WITH_DEVICES = new Set([LIVE_MODE, "demo"]);

/** What the page shows until the first state arrives. */
export const EMPTY_STATE = Object.freeze({
  mode: "connecting", projects: {}, pending: [], outbox: {}, inbox: [], usage: null, accounts: null, timeline: null, generatedAt: null, security: null,
  runner: { isAvailable: false, liveAgents: {}, liveOptions: {} },
  memory: { counts: {}, version: 0 },
  library: { counts: {} },
  changes: {},
});
