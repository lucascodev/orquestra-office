import { box, group } from "../kit.js";

const WINDOW_KIND = "window";
const NIGHT_SKY = "#141d3d";
const STAR = "#dfe8ff";
const STARS = [[0.12, 0.7], [0.3, 0.35], [0.42, 0.8], [0.64, 0.6], [0.78, 0.25], [0.9, 0.72]];
const FRAME = 0.05;
const HIDDEN = 1e-4;

// The night is a pane of its own over the one of the day, because the furniture never changes color.
function buildNight(parent, { x, y, z, w, d, height }) {
  const half = w / 2;
  const night = group(parent, x, y, z + d + 0.012);
  for (const side of [0, 1]) box(night, [half - FRAME * 1.5, height - FRAME * 2, 0.004], [side * half + (side ? FRAME / 2 : FRAME), FRAME, 0], NIGHT_SKY, { glow: true });
  for (const [across, up] of STARS) box(night, [0.02, 0.02, 0.004], [across * w, up * height, 0.004], STAR, { glow: true });
  return (seconds, { isDark }) => night.scale.setScalar(isDark ? 1 : HIDDEN);
}

export function buildNightWindows(parent, { decor }) {
  const steps = decor.filter(({ kind }) => kind === WINDOW_KIND).map((item) => buildNight(parent, item));
  return (seconds, around) => steps.forEach((step) => step(seconds, around));
}
