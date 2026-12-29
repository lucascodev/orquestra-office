import { ownValueOf } from "../shared/own-value.js";

const nameOf = (names, agentKey) => names.get(agentKey) ?? null;

function withNames(summary, names) {
  const conflicts = summary.conflicts.map((conflict) => ({ ...conflict, withNames: conflict.withAgentKeys.map((key) => nameOf(names, key)).filter(Boolean) }));
  return { ...summary, conflicts };
}

/** Gives each agent the summary of what it changed, or null, with the names of who changed the same files. */
export function withAgentChanges(projects, summaries) {
  const names = new Map(Object.values(projects).flatMap((project) => Object.values(project.agents)).map(({ key, name }) => [key, name]));
  const changesOf = (agentKey) => {
    const summary = ownValueOf(summaries, agentKey);
    return summary ? withNames(summary, names) : null;
  };
  const withChanges = (project) => ({ ...project, agents: Object.fromEntries(Object.entries(project.agents).map(([key, agent]) => [key, { ...agent, changes: changesOf(key) }])) });
  return Object.fromEntries(Object.entries(projects).map(([key, project]) => [key, withChanges(project)]));
}

export const conflictsOf = (agent) => agent?.changes?.conflicts ?? [];
