import { createDailyRounds } from "../behavior/daily-rounds.js";
import { hashOf, rng } from "../shared/seeded-random.js";
import { RAKE_SECONDS } from "../../data/headquarters-garden.js";
import { RAKING_PHASES } from "./raking.js";

const FALL_SECONDS = 4.5;
const SWING = { x: 0.14, z: 0.08 };
const TURNS = 2;
const FULL_TURN = Math.PI * 2;
const CROWN_REACH = 0.45;
const NEAREST = 0.25;
const FARTHEST = 0.95;
const PILE_REACH = 0.13;
const GATHER_STAGGER = 0.2;
const GATHER_SHARE = RAKING_PHASES.baggingFrom - GATHER_STAGGER - 0.02;
const BAG_STAGGER = 0.7;
const SACK_MOUTH = 0.42;
const TOSS = 0.25;
// Nobody sees the foot of the other trees, behind the walls: their leaves just go.
const UNSEEN = { schedule: { hours: [[0, 24]], everyMinutes: 15 }, startsIn: 0, pile: { x: 0, z: 0 }, sack: { x: 0, z: 0 } };
const STILL_SHARE = 0.6;

const between0And1 = (value) => Math.min(1, Math.max(0, value));
const eased = (share) => share * share * (3 - 2 * share);
const mix = (from, to, share) => from + (to - from) * share;

function around(random, nearest, farthest) {
  const angle = random() * FULL_TURN;
  const reach = mix(nearest, farthest, random());
  return { x: Math.cos(angle) * reach, z: Math.sin(angle) * reach };
}

/**
 * The leaves of one tree: each falls once between two rakings, at another moment and to another place every time, and lies there
 * until the gardener rakes it into the pile and puts it in the sack. Drawn from the number of the raking, so any moment can be asked for on its own.
 */
export function createLeafFall({ id, height, raking }) {
  const { schedule, startsIn, pile, sack } = raking ?? UNSEEN;
  const rounds = createDailyRounds(schedule);
  let lastWait = null;
  const lastDrawn = new Map();

  function drawn(leaf, round) {
    const last = lastDrawn.get(leaf);
    if (last?.round === round) return last;
    const random = rng(hashOf(`${id}|${leaf}|${round}`));
    const gathered = around(random, 0, PILE_REACH);
    const next = {
      round, start: around(random, 0, CROWN_REACH), landing: around(random, NEAREST, FARTHEST), fallsAt: random(),
      turn: random() * FULL_TURN, delay: random() * GATHER_STAGGER, gathered: { x: pile.x + gathered.x, z: pile.z + gathered.z },
    };
    lastDrawn.set(leaf, next);
    return next;
  }

  // From the end of one raking to the start of the next; most calls ask about the same one again.
  function waitAt(seconds) {
    if (lastWait && seconds >= lastWait.from && seconds < lastWait.rakedAt) return lastWait;
    const round = rounds.lastAt(seconds - startsIn - RAKE_SECONDS).number + 1;
    const until = rounds.startOf(round) + startsIn;
    lastWait = { round, from: rounds.startOf(round - 1) + startsIn + RAKE_SECONDS, until, rakedAt: until + RAKE_SECONDS };
    return lastWait;
  }

  function falling({ start, landing, turn }, share) {
    const swing = Math.sin(share * TURNS * FULL_TURN);
    return {
      x: mix(start.x, landing.x, share) + swing * SWING.x, y: height * (1 - share), z: mix(start.z, landing.z, share) + swing * SWING.z,
      turn: turn + (1 - share) * TURNS * FULL_TURN, amount: 1,
    };
  }

  function raked({ landing, gathered, turn, delay }, share) {
    const moved = eased(between0And1((share - delay) / GATHER_SHARE));
    const bagging = between0And1((share - RAKING_PHASES.baggingFrom) / (1 - RAKING_PHASES.baggingFrom));
    const tossed = eased(between0And1((bagging - (delay / GATHER_STAGGER) * BAG_STAGGER) / (1 - BAG_STAGGER)));
    const at = { x: mix(landing.x, gathered.x, moved), z: mix(landing.z, gathered.z, moved) };
    return {
      x: mix(at.x, sack.x, tossed), y: tossed * SACK_MOUTH + Math.sin(tossed * Math.PI) * TOSS, z: mix(at.z, sack.z, tossed),
      turn: turn + (moved + tossed) * FULL_TURN, amount: tossed < 1 ? 1 : 0,
    };
  }

  function lyingStill(leaf) {
    const drawnLeaf = drawn(leaf, 0);
    return drawnLeaf.fallsAt < STILL_SHARE ? falling(drawnLeaf, 1) : null;
  }

  // Null while the leaf is still on the tree.
  return function leafAt(leaf, seconds) {
    if (seconds === null) return lyingStill(leaf);
    const { round, from, until } = waitAt(seconds);
    const drawnLeaf = drawn(leaf, round);
    if (seconds >= until) return raked(drawnLeaf, (seconds - until) / RAKE_SECONDS);
    const fallsAt = from + drawnLeaf.fallsAt * (until - from - FALL_SECONDS);
    return seconds < fallsAt ? null : falling(drawnLeaf, between0And1((seconds - fallsAt) / FALL_SECONDS));
  };
}
