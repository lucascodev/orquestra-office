import { hashOf } from "../shared/seeded-random.js";

export const PAIR_GAME = "pingpong";
// Counted from the call, so it covers the longest walk to the table and still leaves time to play.
export const MATCH_MS = 90_000;
const PLAYERS = 2;
const NO_MATCH = { players: [], since: null };

const withoutGame = (wish) => wish.filter((activity) => activity !== PAIR_GAME);

function matchIn(places) {
  const atTable = [...places].filter(([, place]) => place.stop?.activityId === PAIR_GAME);
  return atTable.length === 0 ? NO_MATCH : { players: atTable.map(([key]) => key), since: atTable[0][1].matchSince };
}

function partnerOf(player, candidates) {
  const affinity = (key) => hashOf(`${player}|${key}`);
  return [...candidates].sort((a, b) => affinity(a) - affinity(b))[0] ?? null;
}

function newPlayersAmong(keys, isEager, wasPlaying) {
  const eager = keys.filter(isEager);
  const first = eager.find(wasPlaying) ?? eager[0];
  if (first === undefined) return [];
  const others = keys.filter((key) => key !== first);
  const rested = others.filter((key) => !wasPlaying(key));
  const partner = rested.find(isEager) ?? partnerOf(first, rested.length > 0 ? rested : others);
  return partner === null ? [] : [first, partner];
}

// The two come and go together: a match lasts its time whatever each one would do next, and goes on while either still wants it.
function nextMatch(wishes, { seatCount, previous, now }) {
  if (seatCount < PLAYERS) return NO_MATCH;
  const current = matchIn(previous);
  const isEager = (key) => wishes.get(key)[0] === PAIR_GAME;
  const isPairFree = current.players.length === PLAYERS && current.players.every((key) => wishes.has(key));
  const isTimeLeft = now !== null && now - current.since < MATCH_MS;
  if (isPairFree && (isTimeLeft || current.players.some(isEager))) return current;
  return { players: newPlayersAmong([...wishes.keys()], isEager, (key) => current.players.includes(key)), since: now };
}

// Nobody plays alone: whoever feels like a match calls someone else with free time, and with nobody to call does something else.
export function wishesWithGamePairs(wishes, { seatCount, previous, now }) {
  const { players, since } = nextMatch(wishes, { seatCount, previous, now });
  const paired = new Map([...wishes].map(([key, wish]) => [key, players.includes(key) ? [PAIR_GAME, ...withoutGame(wish)] : withoutGame(wish)]));
  return { wishes: paired, matchSince: since };
}

const isAtTable = ({ activityId, isStill }) => activityId === PAIR_GAME && isStill;

// The ball only flies once both are at the table: the first to get there waits.
export function ralliersAmong(people) {
  const atTable = people.filter(isAtTable).map(({ key }) => key);
  return new Set(atTable.length >= PLAYERS ? atTable : []);
}
