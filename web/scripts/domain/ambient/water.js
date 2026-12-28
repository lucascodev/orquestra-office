import { cycleShare } from "./cycle.js";

const ARC_PEAK = 4;

export function dropAt({ from, to, rise }, share) {
  const along = (axis) => from[axis] + (to[axis] - from[axis]) * share;
  return { x: along("x"), y: along("y") + ARC_PEAK * rise * share * (1 - share), z: along("z") };
}

export function jetsAround({ x, z }, { count, fromRadius, toRadius, fromY, toY, rise }) {
  return Array.from({ length: count }, (_, index) => {
    const angle = (index / count) * Math.PI * 2;
    const at = (radius, y) => ({ x: x + Math.cos(angle) * radius, y, z: z + Math.sin(angle) * radius });
    return { from: at(fromRadius, fromY), to: at(toRadius, toY), rise };
  });
}

export function fishAt({ x, z }, { radius, wander, everySeconds, offset }, seconds) {
  const angle = cycleShare(seconds, everySeconds, offset) * Math.PI * 2;
  const reach = radius + Math.sin(angle * 3) * wander;
  return { x: x + Math.cos(angle) * reach, z: z + Math.sin(angle) * reach, heading: -angle };
}
