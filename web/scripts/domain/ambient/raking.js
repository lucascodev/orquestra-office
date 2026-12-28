const BAGGING_FROM = 0.66;
const STROKE_SECONDS = 1.6;
const PULL_SHARE = 0.6;
const SCOOP_SECONDS = 1.25;

export const RAKING_PHASES = { baggingFrom: BAGGING_FROM };

const between0And1 = (value) => Math.min(1, Math.max(0, value));
const eased = (share) => share * share * (3 - 2 * share);

// One stroke pulls the leaves in along the ground, and then the rake goes back out through the air to the other side.
function strokeAt(elapsed) {
  const strokes = elapsed / STROKE_SECONDS;
  const share = strokes % 1;
  const side = Math.floor(strokes) % 2 ? 1 : -1;
  if (share < PULL_SHARE) return { side, nextSide: side, near: eased(share / PULL_SHARE), lift: 0 };
  const back = (share - PULL_SHARE) / (1 - PULL_SHARE);
  return { side, nextSide: -side, near: 1 - eased(back), lift: Math.sin(back * Math.PI) };
}

/**
 * What the gardener does at a tree: waits leaning on the rake, rakes stroke by stroke and then bends to put the pile in the sack.
 * "elapsed" is null when nothing moves.
 */
export function rakingAt(elapsed, workSeconds) {
  if (elapsed === null || elapsed < 0) return { phase: "waiting" };
  const share = elapsed / workSeconds;
  if (share < BAGGING_FROM) return { phase: "raking", stroke: strokeAt(elapsed) };
  const bagged = between0And1((share - BAGGING_FROM) / (1 - BAGGING_FROM));
  const scoop = ((elapsed - BAGGING_FROM * workSeconds) / SCOOP_SECONDS) % 1;
  return { phase: "bagging", bagged, toSack: (1 - Math.cos(scoop * Math.PI * 2)) / 2 };
}
