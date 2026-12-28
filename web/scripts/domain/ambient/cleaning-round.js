import { DIRT_KINDS } from "../../data/headquarters-ambient.js";
import { createDailyRounds } from "../behavior/daily-rounds.js";
import { hashOf, rng } from "../shared/seeded-random.js";
import { lapOf, placeAlong, straightsOf } from "./patrol.js";

// A robot leaves its path and is back on it within this distance of the dirt, so none lies closer than that to a corner.
const SWERVE_REACH = 0.9;
const LATEST_SHARE = 0.6;
const PICKUP_DISTANCE = 0.2;
const MISSING_CHANCE = 0.25;
const SMALLEST = 0.7;
const LARGEST = 1.25;
// A robot that waits for people takes longer than a lap: nothing falls behind it until it had time to be back on its base.
const LAPS_UNTIL_BACK = 2;

const between0And1 = (value) => Math.min(1, Math.max(0, value));
const pullOf = (gap) => (Math.abs(gap) < SWERVE_REACH ? Math.cos((gap / SWERVE_REACH) * (Math.PI / 2)) ** 2 : 0);

export const toTheSide = ({ x, z, heading }, side) => ({ x: x + Math.cos(heading) * side, z: z - Math.sin(heading) * side, heading });

function placeOnStraights(straights, share) {
  let left = share * straights.reduce((sum, { length }) => sum + length, 0);
  for (const straight of straights) {
    if (left < straight.length) return { distance: straight.start + left, sway: straight.sway };
    left -= straight.length;
  }
  const last = straights.at(-1);
  return { distance: last.start + last.length, sway: last.sway };
}

/**
 * The laps of one robot and the dirt each of them finds. A lap leaves the base, picks everything up and ends on the base again;
 * until the next one the dirt gathers little by little, somewhere else every time, and some of it not at all. Everything is
 * drawn from the number of the lap, so any moment can be asked for without having lived the ones before.
 */
export function createCleaningRound({ id, path, speed, dirt, schedule }) {
  const lap = lapOf(path);
  const straights = straightsOf(path, SWERVE_REACH);
  const { startOf, lastAt } = createDailyRounds(schedule);
  const drawnByRound = new Map();

  function draw(entry, round) {
    const random = rng(hashOf(`${id}|${entry}|${round}`));
    const { distance, sway } = placeOnStraights(straights, random());
    const from = startOf(round - 1) + (LAPS_UNTIL_BACK * lap) / speed;
    const until = startOf(round);
    const side = (random() * 2 - 1) * sway;
    const turn = random() * Math.PI * 2;
    const size = SMALLEST + random() * (LARGEST - SMALLEST);
    const appearsAt = from + (until - from) * LATEST_SHARE * random();
    return { distance, side, turn, size, appearsAt, gathersIn: Math.min(DIRT_KINDS[dirt[entry]].gatherSeconds, until - appearsAt), isMissing: random() < MISSING_CHANCE };
  }

  // Only the lap under way and the next one are ever asked about, over and over.
  function dirtOf(round) {
    if (!drawnByRound.has(round)) {
      for (const old of drawnByRound.keys()) if (Math.abs(old - round) > 1) drawnByRound.delete(old);
      drawnByRound.set(round, dirt.map((_, entry) => draw(entry, round)));
    }
    return drawnByRound.get(round);
  }

  function sideAt(round, travelled) {
    let pulls = 0;
    let side = 0;
    for (const spot of dirtOf(round)) {
      const pull = spot.isMissing ? 0 : pullOf(travelled - spot.distance);
      pulls += pull;
      side += pull * spot.side;
    }
    return side / Math.max(1, pulls);
  }

  /** Where the robot is after "travelled" of a lap, "dodge" to the side of where the dirt alone would take it. */
  const placeAt = (round, travelled, dodge = 0) => toTheSide(placeAlong(path, Math.min(travelled, lap)), sideAt(round, travelled) + dodge);

  /** "amount" goes from 0 to 1 as the dirt gathers, and back as the robot takes it. */
  function dirtAt(entry, seconds, { round, travelled }) {
    const current = dirtOf(round)[entry];
    const spot = travelled < current.distance ? current : dirtOf(round + 1)[entry];
    const left = spot === current ? between0And1((spot.distance - travelled) / PICKUP_DISTANCE) : 1;
    const gathered = spot.isMissing ? 0 : between0And1((seconds - spot.appearsAt) / spot.gathersIn);
    return { ...toTheSide(placeAlong(path, spot.distance), spot.side), turn: spot.turn, size: spot.size, amount: gathered * left };
  }

  return { lap, lastAt, placeAt, dirtAt };
}
