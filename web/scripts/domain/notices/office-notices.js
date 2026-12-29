import { conflictsOf } from "../office/agent-changes.js";
import { newArrivals, requesterOf } from "../office/pending-queue.js";
import { isWorking, NEEDS_YOU_STATUS as NEEDS_YOU, statusOf } from "../office/agent-status.js";
import { joinNames } from "../text/join-names.js";
import { lastTestRunOf } from "../work-sheet/test-fields.js";

const SAME_FILE = "same-file";
export const NOTICE_KINDS = Object.freeze(["needs-you", "turn-finished", "error", "tests-failed", SAME_FILE]);

const LONG_TURN_MS = 60_000;
// The status and the request of one same question reach the page as two states, a moment apart.
const SAME_QUESTION_MS = 5_000;
const PROMPT_ACTION = "prompt-received";
const BLOCKED = "blocked";
const TURN_END_STATUSES = new Set(["break", "waiting"]);
const OFFICE_OF_MODE = { live: "live", offline: "live", demo: "demo" };

const agentsOf = (projects) => Object.values(projects).flatMap((project) => Object.values(project.agents));
const isInTurn = (agent) => isWorking(agent) || statusOf(agent) === NEEDS_YOU;

// The log keeps only the last actions: when the message that started the turn has left it, the oldest one is close enough.
function turnStartInLog(agent, now) {
  const log = agent.log ?? [];
  return (log.findLast(({ actionId }) => actionId === PROMPT_ACTION) ?? log[0])?.at ?? now;
}

function turnStartOf(agent, before, now) {
  if (!isInTurn(agent)) return null;
  if (!before) return turnStartInLog(agent, now);
  return before.turnStartedAt ?? now;
}

const conflictIdOf = ({ path, withAgentKeys }) => [path, ...withAgentKeys].join("\n");

const factsOf = (agent, before, now) => ({
  status: statusOf(agent),
  turnStartedAt: turnStartOf(agent, before, now),
  lastRunAt: lastTestRunOf(agent.tests)?.finishedAt ?? null,
  askedAt: before?.askedAt ?? null,
  conflictIds: new Set(conflictsOf(agent).map(conflictIdOf)),
});

function asksNow(agent, before, hasNewRequest, now) {
  const hasStartedAsking = statusOf(agent) === NEEDS_YOU && before?.status !== NEEDS_YOU;
  if (!hasNewRequest && !hasStartedAsking) return false;
  return !before?.askedAt || now - before.askedAt > SAME_QUESTION_MS;
}

function hasFinishedLongTurn(agent, before, now) {
  if (agent.kind !== "main" || !TURN_END_STATUSES.has(statusOf(agent))) return false;
  return before.turnStartedAt !== null && now - before.turnStartedAt > LONG_TURN_MS;
}

function hasNewFailedRun(agent, before) {
  const run = lastTestRunOf(agent.tests);
  return run !== null && !run.isOk && run.finishedAt !== null && run.finishedAt !== before.lastRunAt;
}

// Both sides of a conflict know about it; only the first of them, by key, tells, in the name of all.
function newConflictOf(agent, before) {
  return conflictsOf(agent).find((conflict) => !before.conflictIds.has(conflictIdOf(conflict)) && conflict.withAgentKeys.every((key) => agent.key < key)) ?? null;
}

function changesOf(agent, before, now) {
  if (!before) return [];
  return [
    ...(hasFinishedLongTurn(agent, before, now) ? ["turn-finished"] : []),
    ...(statusOf(agent) === BLOCKED && before.status !== BLOCKED ? ["error"] : []),
    ...(hasNewFailedRun(agent, before) ? ["tests-failed"] : []),
  ];
}

/**
 * Compares the office with what was seen before and gives what is worth calling the person for. The first state of each
 * office only fills the memory. A notice says who and where, never the command: it may show on a locked screen.
 */
export function observeOffice(memory, { mode, projects, pending }, now) {
  const office = OFFICE_OF_MODE[mode] ?? null;
  if (!office) return { memory: null, notices: [] };
  const known = memory?.office === office ? memory : null;
  const askers = new Set(newArrivals(known?.requestIds ?? new Set(), pending).map((request) => request.agentKey));
  const agents = new Map();
  const notices = [];

  for (const agent of agentsOf(projects)) {
    const before = known?.agents.get(agent.key) ?? null;
    const facts = factsOf(agent, before, now);
    const asks = asksNow(agent, before, askers.has(agent.key), now);
    if (asks) facts.askedAt = now;
    agents.set(agent.key, facts);
    if (!known) continue;
    const { name: agentName, projectName } = requesterOf(projects, agent.key);
    for (const kind of [...(asks ? ["needs-you"] : []), ...changesOf(agent, before, now)]) {
      notices.push({ kind, agentKey: agent.key, agentName, projectName, tag: `${kind}:${agent.key}` });
    }
    const conflict = before && newConflictOf(agent, before);
    if (conflict) notices.push({ kind: SAME_FILE, agentKey: agent.key, agentName: joinNames([agentName, ...conflict.withNames]), projectName, tag: `${SAME_FILE}:${agent.key}` });
  }

  return { memory: { office, agents, requestIds: new Set(pending.map(({ id }) => id)) }, notices };
}

/** How many agents wait for the person, with a request on the page or only in the terminal. */
export function peopleWaiting({ projects, pending }) {
  const waiting = agentsOf(projects).filter((agent) => statusOf(agent) === NEEDS_YOU).map(({ key }) => key);
  return new Set([...waiting, ...pending.map(({ agentKey }) => agentKey)]).size;
}
