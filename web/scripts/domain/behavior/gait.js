const LEG = 0.84;
const FULL_TURN = Math.PI * 2;
const STROLL_SWING = 0.48;
const SWING_PER_PACE = 0.16;
const WIDEST_SWING = 0.74;
const KNEE_BEND = 1.05;
const ARM_SHARE = 0.85;

// Whoever hurries takes longer steps, not only quicker ones.
const swingOf = (pace) => Math.min(WIDEST_SWING, STROLL_SWING + Math.max(0, pace - 1) * SWING_PER_PACE);

/** How far the phase of the walk goes over a distance, so that the foot on the floor stays where it was put. */
export const strideOver = (distance, pace) => (distance * FULL_TURN) / (4 * LEG * Math.sin(swingOf(pace)));

/** The angles of the legs and arms at a phase of the walk, left first, and how much the hips go down between steps. */
export function gaitAt(phase, pace) {
  const swing = swingOf(pace);
  const legs = [0, Math.PI].map((offset) => ({
    forward: Math.sin(phase + offset) * swing,
    // The knee only bends while the foot is in the air on its way forward.
    knee: Math.max(0, Math.cos(phase + offset)) * KNEE_BEND * (swing / STROLL_SWING),
  }));
  const arms = [Math.PI, 0].map((offset) => Math.sin(phase + offset) * swing * ARM_SHARE);
  return { legs, arms, drop: LEG * (1 - Math.cos(Math.sin(phase) * swing)), twist: Math.sin(phase) * swing * 0.18 };
}

const wrapped = (angle) => Math.atan2(Math.sin(angle), Math.cos(angle));

/** Turns towards a heading the short way round, no more than "most" at once. */
export function turnedTowards(angle, heading, most) {
  const left = wrapped(heading - angle);
  return Math.abs(left) <= most ? heading : angle + Math.sign(left) * most;
}
