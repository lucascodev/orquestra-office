import { conflictsOf } from "./agent-changes.js";

const sumOf = (summaries, field) => summaries.reduce((total, summary) => total + summary[field], 0);

/** What the sessions of an island changed, added up; a session's own count already has its subagents'. Null when nothing did. */
export function islandChanges(agents) {
  const sessions = agents.filter((agent) => agent.kind !== "subagent" && agent.changes);
  if (sessions.length === 0) return null;
  const summaries = sessions.map(({ changes }) => changes);
  const conflicts = new Map();
  for (const agent of sessions) {
    for (const { path, withNames } of conflictsOf(agent)) conflicts.set(path, new Set([...(conflicts.get(path) ?? []), agent.name, ...withNames]));
  }
  return {
    files: sumOf(summaries, "files"), added: sumOf(summaries, "added"), removed: sumOf(summaries, "removed"),
    conflicts: [...conflicts].map(([path, names]) => ({ path, names: [...names].sort() })),
  };
}
