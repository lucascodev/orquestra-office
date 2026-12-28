import { hashOf, rng } from "../shared/seeded-random.js";

const FULL_TURN = Math.PI * 2;
const GRAVITY = 2.2;
const DRAG = 1.6;
const START_HEIGHT = 1.5;
const FLOOR = 0.03;
const LIFT = { least: 1.6, spread: 1.4 };
const PUSH = { least: 0.4, spread: 1.5 };
const SPIN = { least: 4, spread: 8 };
const LANDED_SECONDS = 1.1;
const SHRINK_SECONDS = 0.5;

const between0And1 = (value) => Math.min(1, Math.max(0, value));

/**
 * One piece of paper of a burst, measured from the feet of whoever celebrates. The air stops the sideways push early and the
 * piece then falls on the floor, lies there for a moment and shrinks away. Null when it is gone.
 */
export function confettiPieceAt(burstId, piece, seconds) {
  if (seconds < 0) return null;
  const random = rng(hashOf(`${burstId}|${piece}`));
  const angle = random() * FULL_TURN;
  const push = PUSH.least + random() * PUSH.spread;
  const lift = LIFT.least + random() * LIFT.spread;
  const spin = SPIN.least + random() * SPIN.spread;
  const landsAt = (lift + Math.sqrt(lift ** 2 + 2 * GRAVITY * (START_HEIGHT - FLOOR))) / GRAVITY;
  const inTheAir = Math.min(seconds, landsAt);
  const shrunk = between0And1((seconds - landsAt - LANDED_SECONDS + SHRINK_SECONDS) / SHRINK_SECONDS);
  if (shrunk === 1) return null;
  const reach = (push * (1 - Math.exp(-DRAG * inTheAir))) / DRAG;
  const isLanded = seconds >= landsAt;
  return {
    x: Math.cos(angle) * reach, y: Math.max(FLOOR, START_HEIGHT + lift * inTheAir - (GRAVITY * inTheAir ** 2) / 2), z: Math.sin(angle) * reach,
    turn: angle + spin * inTheAir * 0.5, tilt: isLanded ? 0 : spin * inTheAir, amount: 1 - shrunk,
  };
}
