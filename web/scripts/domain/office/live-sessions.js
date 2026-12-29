export const agentKeyOfSession = (session) => `claude:${session.sessionId}`;

export const liveSessionOf = (sessions, agentKey) => sessions.find((session) => session.sessionId && session.status !== "ended" && agentKeyOfSession(session) === agentKey) ?? null;

// The model and the permission mode the office last switched each live session to, by agent; null until it switched one.
export const liveOptionsOf = (sessions) => Object.fromEntries(sessions.filter((session) => liveSessionOf(sessions, agentKeyOfSession(session)))
  .map((session) => [agentKeyOfSession(session), { model: session.model ?? null, mode: session.mode ?? null }]));

export const liveAgentsOf = (sessions) => Object.fromEntries(sessions.filter((session) => liveSessionOf(sessions, agentKeyOfSession(session))).map((session) => [agentKeyOfSession(session), session.status]));
