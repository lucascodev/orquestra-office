import { cycleShare } from "./cycle.js";

const FULL_TURN = Math.PI * 2;
const SWAY = 0.022;
const FLUTTER = 0.008;
const SWAY_SECONDS = 5.2;
const FLUTTER_SECONDS = 1.7;
const WAVE_SECONDS = 1.5;
const WAVES_ALONG_FLAG = 1.1;
const FLAG_SWING = 0.17;
const STILL = Object.freeze({ x: 0, z: 0 });

const waveOf = (seconds, everySeconds, offset) => Math.sin(cycleShare(seconds, everySeconds, offset) * FULL_TURN);

export function swayAt(offset, seconds) {
  if (seconds === null) return STILL;
  return {
    x: waveOf(seconds, SWAY_SECONDS, offset) * SWAY + waveOf(seconds, FLUTTER_SECONDS, offset) * FLUTTER,
    z: waveOf(seconds, SWAY_SECONDS * 1.3, offset * 2) * SWAY,
  };
}

export const flagSwingAt = (share, seconds) => Math.sin((share * WAVES_ALONG_FLAG - cycleShare(seconds, WAVE_SECONDS)) * FULL_TURN) * FLAG_SWING * share;
