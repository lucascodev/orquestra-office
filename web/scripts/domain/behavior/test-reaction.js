import { lastTestRunOf } from "../work-sheet/test-fields.js";

export const TEST_REACTION_MS = 5_000;

export function testOutcomeOf(agent) {
  const run = lastTestRunOf(agent?.tests);
  return run && run.finishedAt !== null ? { isOk: run.isOk, finishedAt: run.finishedAt } : null;
}

// Read from when the run ended and not from the update that brought it, so opening the page never celebrates an old result.
export function testReactionAt(outcome, now) {
  if (!outcome) return null;
  const elapsedMs = now - outcome.finishedAt;
  if (elapsedMs < 0 || elapsedMs >= TEST_REACTION_MS) return null;
  return { id: outcome.isOk ? "cheering" : "wincing", runAt: outcome.finishedAt, elapsedSeconds: elapsedMs / 1_000 };
}
