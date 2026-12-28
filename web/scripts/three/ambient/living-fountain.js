import { FOUNTAIN_FISH } from "../../data/headquarters-ambient.js";
import { HEADQUARTERS_PALETTE } from "../../data/headquarters-palette.js";
import { cycleShare } from "../../domain/ambient/cycle.js";
import { dropAt, fishAt, jetsAround } from "../../domain/ambient/water.js";
import { box, clump, cyl, group, ripple, shade } from "../kit.js";
import { FOUNTAIN_LEVELS } from "../furniture/yard-garden.js";

const { water: WATER, spray: SPRAY } = HEADQUARTERS_PALETTE.yard;
const { basinWater: BASIN_Y, bowlWater: BOWL_Y } = FOUNTAIN_LEVELS;
const JET_COUNT = 8;
const DROPS_PER_JET = 7;
const FALL_SECONDS = 0.95;
const JET_REACH = 0.74;
const PLUME_DROPS = 9;
const PLUME_SECONDS = 0.8;
const PLUME_HEIGHT = 0.62;
const PLUME_SPREAD = 0.16;
const GOLDEN_ANGLE = 2.4;
const RIPPLES = 3;
const RIPPLE_SECONDS = 2.6;
const RIPPLE_FROM = 0.42;
const BOWL_RIPPLE_REACH = 0.27;
const BOWL_RIPPLE_SECONDS = 1.4;
const DROP_SIZE = 0.075;

function buildSpray(parent, center) {
  const jets = jetsAround(center, { count: JET_COUNT, fromRadius: 0.26, toRadius: JET_REACH, fromY: BOWL_Y, toY: BASIN_Y, rise: 0.24 });
  const plume = Array.from({ length: PLUME_DROPS }, (_, index) => {
    const angle = index * GOLDEN_ANGLE;
    const to = { x: center.x + Math.cos(angle) * PLUME_SPREAD, y: BOWL_Y, z: center.z + Math.sin(angle) * PLUME_SPREAD };
    return { arc: { from: { ...center, y: BOWL_Y }, to, rise: PLUME_HEIGHT }, offset: index / PLUME_DROPS, everySeconds: PLUME_SECONDS };
  });
  const falling = jets.flatMap((arc, jet) => Array.from({ length: DROPS_PER_JET }, (_, drop) => ({ arc, offset: (drop + (jet % 2) / 2) / DROPS_PER_JET, everySeconds: FALL_SECONDS })));
  const drops = [...plume, ...falling].map((drop, index) => ({ ...drop, mesh: clump(parent, DROP_SIZE * (index % 3 ? 1 : 0.7), [0, 0, 0], index % 2 ? SPRAY : "#ffffff", { glow: true }) }));
  return (seconds) => drops.forEach(({ arc, offset, everySeconds, mesh }) => {
    const { x, y, z } = dropAt(arc, cycleShare(seconds, everySeconds, offset));
    mesh.position.set(x, y, z);
  });
}

function buildRipples(parent, { x, z }, { y, from, reach, everySeconds, color }) {
  const rings = Array.from({ length: RIPPLES }, (_, index) => ({ ring: ripple(parent, from, [x, y + index * 0.001, z], color), offset: index / RIPPLES }));
  return (seconds) => rings.forEach(({ ring, offset }) => {
    const radius = from + (reach - from) * cycleShare(seconds, everySeconds, offset);
    ring.scale.set(radius * 2, 1, radius * 2);
  });
}

function buildFish(parent, center) {
  const school = FOUNTAIN_FISH.map((swim) => {
    const fish = group(parent, 0, BASIN_Y);
    box(fish, [0.07, 0.012, 0.17], [-0.035, 0, -0.07], swim.color, { shadow: false });
    const tail = group(fish, 0, 0, -0.07);
    box(tail, [0.05, 0.01, 0.08], [-0.025, 0, -0.08], shade(swim.color, -0.15), { shadow: false });
    return { swim, fish, tail };
  });
  return (seconds) => school.forEach(({ swim, fish, tail }) => {
    const { x, z, heading } = fishAt(center, swim, seconds);
    fish.position.set(x, BASIN_Y, z);
    fish.rotation.y = heading;
    tail.rotation.y = Math.sin(cycleShare(seconds, 0.6, swim.offset) * Math.PI * 2) * 0.5;
  });
}

export function buildLivingFountain(parent, { fountain }) {
  const center = { x: fountain.x, z: fountain.z };
  const rippleColor = shade(WATER, 0.25);
  cyl(parent, 0.05, 0.12, [center.x, BOWL_Y - 0.02, center.z], SPRAY, { glow: true });
  const steps = [
    buildFish(parent, center),
    buildRipples(parent, center, { y: BASIN_Y + 0.014, from: RIPPLE_FROM, reach: fountain.radius - 0.17, everySeconds: RIPPLE_SECONDS, color: rippleColor }),
    buildRipples(parent, center, { y: BOWL_Y + 0.004, from: 0.08, reach: BOWL_RIPPLE_REACH, everySeconds: BOWL_RIPPLE_SECONDS, color: rippleColor }),
    buildSpray(parent, center),
  ];
  return (seconds) => steps.forEach((step) => step(seconds));
}
