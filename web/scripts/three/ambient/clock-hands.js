import { HEADQUARTERS_PALETTE } from "../../data/headquarters-palette.js";
import { clockHandsAt } from "../../domain/ambient/clock-hands.js";
import { DARK } from "../furniture/parts.js";
import { box, group } from "../kit.js";
import { mounted } from "../furniture/wall-decor.js";

const CLOCK_KIND = "wallClock";

function hand(parent, [length, width], depth, color) {
  const turning = group(parent, 0, 0, depth);
  box(turning, [width, length, 0.006], [-width / 2, -width / 2, 0], color, { shadow: false });
  return turning;
}

function buildHands(parent, item) {
  const { g, face } = mounted(parent, item);
  const radius = item.height / 2;
  const dial = group(g, 0, item.y + radius, face + 0.012);
  const hour = hand(dial, [radius * 0.5, 0.03], 0, DARK);
  const minute = hand(dial, [radius * 0.72, 0.022], 0.008, HEADQUARTERS_PALETTE.accent);
  return (now) => {
    const turned = clockHandsAt(now);
    hour.rotation.z = -turned.hour;
    minute.rotation.z = -turned.minute;
  };
}

export function buildClockHands(parent, { decor }) {
  const steps = decor.filter(({ kind }) => kind === CLOCK_KIND).map((item) => buildHands(parent, item));
  return (seconds, { hour }) => steps.forEach((step) => step(hour));
}
