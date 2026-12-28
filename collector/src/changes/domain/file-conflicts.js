const CONFLICT_WINDOW_MS = 30 * 60_000;

const isClose = (a, b) => Math.abs(a - b) <= CONFLICT_WINDOW_MS;

function lastTouches(sessions) {
  const files = new Map();
  for (const { sessionKey, changes } of sessions) {
    for (const { fileKey, path, at } of changes) {
      const touches = files.get(fileKey) ?? new Map();
      touches.set(sessionKey, { sessionKey, path, at: Math.max(at, touches.get(sessionKey)?.at ?? 0) });
      files.set(fileKey, touches);
    }
  }
  return [...files.values()].map((touches) => [...touches.values()]);
}

/**
 * The files two or more sessions changed within half an hour of each other, by session. Files are compared by their whole
 * path, so the same file in two worktrees is no conflict, and one nobody touched for half an hour stops being one.
 */
export function conflictsBySession(sessions, now) {
  const conflicts = new Map(sessions.map(({ sessionKey }) => [sessionKey, []]));
  for (const touches of lastTouches(sessions)) {
    for (const mine of touches) {
      const others = touches.filter((other) => other !== mine && isClose(other.at, mine.at));
      const at = Math.max(mine.at, ...others.map((other) => other.at));
      if (others.length > 0 && isClose(at, now)) conflicts.get(mine.sessionKey).push({ path: mine.path, withAgentKeys: others.map(({ sessionKey }) => sessionKey), at });
    }
  }
  return conflicts;
}
