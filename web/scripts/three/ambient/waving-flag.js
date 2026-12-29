import { HEADQUARTERS_PALETTE } from "../../data/headquarters-palette.js";
import { flagSwingAt } from "../../domain/ambient/breeze.js";
import { box, group, shade } from "../kit.js";
import { FLAG, POLE_WIDTH } from "../furniture/yard.js";

const { flag: COLOR } = HEADQUARTERS_PALETTE.yard;
const STRIPS = 10;
const OVERLAP = 1.12;

export function buildWavingFlag(parent, { flagpole }) {
  const { x, z, height, flagWidth } = flagpole;
  const length = flagWidth / STRIPS;
  const cloth = group(parent, x + POLE_WIDTH / 2, height - FLAG.height - FLAG.fromTop, z + POLE_WIDTH);
  const strips = Array.from({ length: STRIPS }, (_, index) => {
    const strip = group(cloth);
    box(strip, [FLAG.thickness, FLAG.height, length * OVERLAP], [-FLAG.thickness / 2, 0, 0], shade(COLOR, index % 2 ? 0 : 0.05));
    return strip;
  });
  return (seconds) => strips.forEach((strip, index) => {
    const from = flagSwingAt(index / STRIPS, seconds);
    const to = flagSwingAt((index + 1) / STRIPS, seconds);
    strip.position.set(from, 0, index * length);
    strip.rotation.y = Math.atan2(to - from, length);
  });
}
