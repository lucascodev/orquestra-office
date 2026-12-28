import { NEEDS_YOU_STATUS, statusOf } from "../office/agent-status.js";
import { findAgent } from "../office/find-agent.js";
import { splitFilePath } from "../terminal/file-path.js";

export const MIN_AWAY_MS = 10 * 60_000;

const KIND = { turn: "turn-finished", error: "error", tests: "tests", request: "request", closed: "session-closed", cost: "cost" };
const FAILURE = { error: "error", tests: "tests" };

const isAbout = (kind) => (entry) => entry.kind === kind;
const countOf = (entries, kind) => entries.filter(isAbout(kind)).length;
const projectNameOf = (projects, projectKey) => (Object.hasOwn(projects, projectKey) ? projects[projectKey].name : splitFilePath(projectKey).name);

function whoIs(projects, agentKey, projectKey) {
  const found = findAgent(projects, agentKey);
  return { agentKey, agentName: found?.agent.name ?? null, projectName: found?.project.name ?? projectNameOf(projects, projectKey) };
}

function waitingNow({ projects, pending }) {
  const asking = pending.map(({ agentKey }) => agentKey);
  const needing = Object.values(projects).flatMap((project) => Object.values(project.agents)).filter((agent) => statusOf(agent) === NEEDS_YOU_STATUS).map(({ key }) => key);
  return [...new Set([...asking, ...needing])].filter((agentKey) => findAgent(projects, agentKey) !== null);
}

// Where the agent ended up: an error or a failed run counts only if nothing after it says otherwise.
function outcomeOf(entries) {
  const lastRun = entries.findLast(isAbout(KIND.tests)) ?? null;
  const lastEnd = entries.findLast(({ kind }) => kind === KIND.error || kind === KIND.turn) ?? null;
  if (lastEnd?.kind === KIND.error) return { failure: FAILURE.error };
  if (lastRun && !lastRun.isOk) return { failure: FAILURE.tests, failed: lastRun.failed ?? null };
  const turns = countOf(entries, KIND.turn);
  const isClosed = countOf(entries, KIND.closed) > 0;
  return turns > 0 || isClosed ? { failure: null, turns, isClosed } : null;
}

/**
 * What happened between two moments, for someone coming back: who waits now, who failed, who finished, each agent in one
 * place only, and the numbers of the period. Null when nothing happened.
 */
export function awaySummary({ entries, since, now }, state) {
  const events = entries.filter(({ kind }) => kind !== KIND.cost);
  if (events.length === 0) return null;
  const waiting = waitingNow(state);
  const others = [...Map.groupBy(events, ({ agentKey }) => agentKey)].filter(([agentKey]) => agentKey && !waiting.includes(agentKey));
  const outcomes = others.map(([agentKey, ofAgent]) => ({ ...whoIs(state.projects, agentKey, ofAgent[0].projectKey), outcome: outcomeOf(ofAgent) })).filter(({ outcome }) => outcome);
  const runs = events.filter(isAbout(KIND.tests));
  return {
    awayMs: now - since,
    waiting: waiting.map((agentKey) => whoIs(state.projects, agentKey, "")),
    failed: outcomes.filter(({ outcome }) => outcome.failure),
    finished: outcomes.filter(({ outcome }) => !outcome.failure),
    totals: {
      requests: countOf(events, KIND.request), turns: countOf(events, KIND.turn), runs: runs.length, failedRuns: runs.filter(({ isOk }) => !isOk).length,
      costUsd: entries.filter(isAbout(KIND.cost)).reduce((total, { costUsd }) => total + costUsd, 0),
    },
  };
}
