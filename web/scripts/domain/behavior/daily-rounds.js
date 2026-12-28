import { DAY_SECONDS, dayOf, HOUR_SECONDS, secondsOfDay } from "../shared/local-time.js";

const MINUTE_SECONDS = 60;

function startsOfDay({ hours, everyMinutes, offsetMinutes = 0 }) {
  const every = everyMinutes * MINUTE_SECONDS;
  return hours.flatMap(([from, to]) => {
    const first = from * HOUR_SECONDS + offsetMinutes * MINUTE_SECONDS;
    const count = Math.max(0, Math.floor((to * HOUR_SECONDS - first) / every));
    return Array.from({ length: count }, (_, index) => first + index * every);
  });
}

/**
 * Work that is done every so often within some hours of the day, one numbered round at a time. The number of a round and the
 * moment it starts follow from each other, so any moment of any day can be asked for without having lived the ones before.
 */
export function createDailyRounds(schedule) {
  const starts = startsOfDay(schedule);

  function startOf(number) {
    const day = Math.floor(number / starts.length);
    return day * DAY_SECONDS + starts[number - day * starts.length];
  }

  /** The last round that started, even if it was on another day. */
  function lastAt(localSeconds) {
    const now = secondsOfDay(localSeconds);
    const number = dayOf(localSeconds) * starts.length + starts.filter((start) => start <= now).length - 1;
    return { number, elapsed: localSeconds - startOf(number) };
  }

  return { startOf, lastAt };
}
