import { hourOf } from "../shared/local-time.js";
import { roundSecondsOf } from "./staff-rounds.js";

// Enough to walk to the first post of the round from the break, or from the street in the morning.
export const GETTING_READY_SECONDS = 45;

const isDuring = ([from, to], hour) => hour >= from && hour < to;

/** What someone of the staff is doing: "onRound", "resting" between rounds, "lunch" or "away". Nobody without hours ever leaves. */
export function staffActivityAt({ hours, lunch, posts, rounds }, localSeconds) {
  if (!hours) return "onRound";
  const hour = hourOf(localSeconds);
  if (lunch && isDuring(lunch, hour)) return "lunch";
  if (!hours.some((shift) => isDuring(shift, hour))) return "away";
  if (!rounds) return "onRound";
  return rounds.lastAt(localSeconds).elapsed < GETTING_READY_SECONDS + roundSecondsOf(posts) ? "onRound" : "resting";
}

/**
 * The seconds of work done in every round so far. The clock of whatever the work changes, like the books of the library: it
 * stands still between rounds, always with the last one finished.
 */
export function workedSecondsAt({ posts, rounds }, localSeconds) {
  if (!rounds) return localSeconds;
  const roundSeconds = roundSecondsOf(posts);
  const { number, elapsed } = rounds.lastAt(localSeconds);
  return number * roundSeconds + Math.min(roundSeconds, Math.max(0, elapsed - GETTING_READY_SECONDS));
}
