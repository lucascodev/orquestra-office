const MIN = 60_000;
const ORQUESTRA = "c:/projetos/orquestra";
const STORE = "c:/projetos/loja-online";
const PLATFORMER = "c:/projetos/jogo-de-plataforma";

// How a stretch of the example office went, in minutes before now.
const HAPPENED = [
  { minutesAgo: 52, kind: "turn-finished", agentKey: "claude:a1", projectKey: ORQUESTRA },
  { minutesAgo: 45, kind: "cost", projectKey: ORQUESTRA, costUsd: 0.84 },
  { minutesAgo: 41, kind: "tests", agentKey: "claude:a2", projectKey: ORQUESTRA, isOk: true, passed: 48, failed: 0 },
  { minutesAgo: 33, kind: "turn-finished", agentKey: "claude:a1", projectKey: ORQUESTRA },
  { minutesAgo: 28, kind: "tests", agentKey: "claude:c10", projectKey: STORE, isOk: false, passed: 31, failed: 2 },
  { minutesAgo: 26, kind: "turn-finished", agentKey: "claude:d10", projectKey: PLATFORMER },
  { minutesAgo: 21, kind: "error", agentKey: "codex:b1", projectKey: ORQUESTRA },
  { minutesAgo: 14, kind: "session-closed", agentKey: "claude:gone", projectKey: STORE },
  { minutesAgo: 10, kind: "cost", projectKey: STORE, costUsd: 0.37 },
  { minutesAgo: 1, kind: "request", agentKey: "claude:c1", projectKey: STORE },
];

export const demoJournal = (since, now) => HAPPENED.map(({ minutesAgo, ...entry }) => ({ at: now - minutesAgo * MIN, ...entry })).filter(({ at }) => at >= since);
