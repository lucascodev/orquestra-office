const sum = (changes, field) => changes.reduce((total, change) => total + change[field], 0);

function fileOf(changes) {
  const last = changes.at(-1);
  return {
    path: last.path, isNew: changes.some(({ isNew }) => isNew), added: sum(changes, "added"), removed: sum(changes, "removed"), lastAt: last.at,
    changes: changes.map(({ at, agentKey, hunks, isClipped }) => ({ at, agentKey, hunks, isClipped })),
  };
}

/** The changes put together by file, the last one touched first. */
export const filesOf = (changes) => [...Map.groupBy(changes, ({ fileKey }) => fileKey).values()].map(fileOf).toSorted((a, b) => b.lastAt - a.lastAt);

export const totalsOf = (changes) => ({ files: new Set(changes.map(({ fileKey }) => fileKey)).size, added: sum(changes, "added"), removed: sum(changes, "removed") });
