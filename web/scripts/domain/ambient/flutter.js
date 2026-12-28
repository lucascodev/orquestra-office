import { cycleShare } from "./cycle.js";

const FULL_TURN = Math.PI * 2;
const FLAP_SECONDS = 0.34;
const WING_OPEN = 1.1;
const BOB_SECONDS = 2.3;
const BOB = 0.12;

export function butterflyAt({ x, z, reachX, reachZ, height, everySeconds, offset }, seconds) {
  const angle = cycleShare(seconds, everySeconds, offset) * FULL_TURN;
  const speedX = Math.cos(angle) * reachX;
  const speedZ = Math.cos(angle * 3 + offset) * reachZ * 3;
  return {
    x: x + Math.sin(angle) * reachX,
    y: height + Math.sin(cycleShare(seconds, BOB_SECONDS, offset) * FULL_TURN) * BOB,
    z: z + Math.sin(angle * 3 + offset) * reachZ,
    heading: Math.atan2(speedX, speedZ),
    wing: seconds === null ? WING_OPEN / 2 : Math.abs(Math.sin(cycleShare(seconds, FLAP_SECONDS, offset) * Math.PI)) * WING_OPEN,
  };
}
