import { AGENT_ACTION } from "./agent-actions.js";

const HOUR_MS = 3_600_000;
const KEPT_MS = 48 * HOUR_MS;
const ENTRY_LIMIT = 3_000;
const COST_STRETCH_MS = 5 * 60_000;

export const JOURNAL_KIND = Object.freeze({
  TURN_FINISHED: "turn-finished", ERROR: "error", TESTS: "tests", REQUEST: "request", SESSION_CLOSED: "session-closed", COST: "cost",
});

const KINDS = new Set(Object.values(JOURNAL_KIND));
const KIND_OF_ACTION = {
  [AGENT_ACTION.TURN_FINISHED]: JOURNAL_KIND.TURN_FINISHED,
  [AGENT_ACTION.TURN_FINISHED_WAITING]: JOURNAL_KIND.TURN_FINISHED,
  [AGENT_ACTION.API_ERROR]: JOURNAL_KIND.ERROR,
  [AGENT_ACTION.TESTS_PASSED]: JOURNAL_KIND.TESTS,
  [AGENT_ACTION.TESTS_FAILED]: JOURNAL_KIND.TESTS,
  [AGENT_ACTION.SESSION_CLOSED]: JOURNAL_KIND.SESSION_CLOSED,
};
const NUMBER_FIELDS = ["passed", "failed", "costUsd"];

const isKept = (now) => (entry) => now - entry.at <= KEPT_MS;
const testNumbersOf = (result) => ({ isOk: result?.isOk === true, passed: result?.passed ?? null, failed: result?.failed ?? null });

/** What an event is worth telling someone who was away: its kind and its numbers, never a text. */
export function journalEntriesOf(event, { agentKey, projectKey, startedNeedingYou }) {
  const who = { at: event.at, agentKey, projectKey };
  const kind = KIND_OF_ACTION[event.actionId];
  return [
    ...(kind ? [{ ...who, kind, ...(kind === JOURNAL_KIND.TESTS && testNumbersOf(event.work?.result)) }] : []),
    ...(startedNeedingYou ? [{ ...who, kind: JOURNAL_KIND.REQUEST }] : []),
  ];
}

export const pruneJournal = (journal, now) => (journal.every(isKept(now)) ? journal : journal.filter(isKept(now)));

export const addToJournal = (journal, entries) => (entries.length === 0 ? journal : [...journal, ...entries].slice(-ENTRY_LIMIT));

// The cost grows a little with every answer, so each project gets one entry for every five minutes.
export function addCostToJournal(journal, { at, projectKey, costUsd }) {
  if (!(costUsd > 0)) return journal;
  const stretchStart = Math.floor(at / COST_STRETCH_MS) * COST_STRETCH_MS;
  const isSameStretch = (entry) => entry.kind === JOURNAL_KIND.COST && entry.projectKey === projectKey && entry.at === stretchStart;
  const index = journal.findLastIndex(isSameStretch);
  if (index === -1) return addToJournal(journal, [{ at: stretchStart, kind: JOURNAL_KIND.COST, projectKey, costUsd }]);
  return journal.with(index, { ...journal[index], costUsd: journal[index].costUsd + costUsd });
}

export const journalWithoutProject = (journal, projectKey) => journal.filter((entry) => entry.projectKey !== projectKey);

const isSavedEntry = (entry) => entry !== null && typeof entry === "object" && Number.isFinite(entry.at) && KINDS.has(entry.kind) && typeof entry.projectKey === "string";

function restoredEntry(saved) {
  const numbers = NUMBER_FIELDS.filter((field) => Number.isFinite(saved[field])).map((field) => [field, saved[field]]);
  return {
    at: saved.at, kind: saved.kind, projectKey: saved.projectKey, ...(typeof saved.agentKey === "string" && { agentKey: saved.agentKey }),
    ...(saved.kind === JOURNAL_KIND.TESTS && { isOk: saved.isOk === true, passed: null, failed: null }), ...Object.fromEntries(numbers),
  };
}

export const restoredJournal = (saved) => (Array.isArray(saved) ? saved.filter(isSavedEntry).map(restoredEntry).slice(-ENTRY_LIMIT) : []);
