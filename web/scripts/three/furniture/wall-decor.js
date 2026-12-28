import { HEADQUARTERS_PALETTE } from "../../data/headquarters-palette.js";
import { box, cyl } from "../kit.js";
import { DARK, facingGroup, METAL } from "./parts.js";

const { accent: ACCENT } = HEADQUARTERS_PALETTE;
const WHITE = "#ffffff";
const BOARD = "#f4f1e6";
const SCREEN_OFF = "#141a26";
const NOTES = ["#ffe066", "#ff9aa2", "#8fd0ff", "#b5e48c", "#ffb86b"];
const KANBAN_COLUMNS = [3, 4, 2, 4];
const NOTE_ROWS = 4;
const BARS = [0.35, 0.6, 0.45, 0.8, 0.55, 0.9, 0.7];
const BAR_COLORS = ["#47e09b", "#4fb7e8", ACCENT];
const POSTER_ART = [
  { paper: "#1f2a44", shapes: [["#ffd166", 0.18, 0.5, 0.64, 0.3], ["#ef476f", 0.3, 0.2, 0.4, 0.22]] },
  { paper: "#f4f1e6", shapes: [["#3a6ab0", 0.14, 0.14, 0.3, 0.72], ["#47b85e", 0.5, 0.14, 0.36, 0.34], ["#e85a3a", 0.5, 0.54, 0.36, 0.32]] },
];
const DART_RINGS = [[1, DARK], [0.78, "#d64545"], [0.56, BOARD], [0.34, "#2f7d5b"], [0.12, "#d64545"]];
const FRAME = 0.05;

// A piece hung on a wall, drawn from its left edge: "face" is how far its front stands out from the middle of the piece.
export function mounted(parent, item) {
  const { g, width, depth } = facingGroup(parent, item);
  return { g, left: -width / 2, width, face: depth / 2 };
}

function panel(parent, item, frameColor, faceColor, { glow = false } = {}) {
  const hung = mounted(parent, item);
  box(hung.g, [hung.width, item.height, hung.face * 2], [hung.left, item.y, -hung.face], frameColor);
  box(hung.g, [hung.width - FRAME * 2, item.height - FRAME * 2, 0.01], [hung.left + FRAME, item.y + FRAME, hung.face], faceColor, { glow, shadow: false });
  return hung;
}

function kanbanBoard(parent, item) {
  const { g, left, width, face } = panel(parent, item, METAL, BOARD);
  const column = (width - FRAME * 2) / KANBAN_COLUMNS.length;
  const row = (item.height - 0.3) / NOTE_ROWS;
  KANBAN_COLUMNS.forEach((notes, index) => {
    const x = left + FRAME + index * column;
    if (index > 0) box(g, [0.015, item.height - FRAME * 2, 0.006], [x, item.y + FRAME, face + 0.01], METAL, { shadow: false });
    box(g, [column - 0.14, 0.05, 0.006], [x + 0.07, item.y + item.height - 0.16, face + 0.01], DARK, { shadow: false });
    for (let note = 0; note < notes; note += 1) {
      const y = item.y + item.height - 0.26 - (note + 1) * row;
      box(g, [column - 0.16, row - 0.06, 0.008], [x + 0.08, y, face + 0.01], NOTES[(index * 2 + note) % NOTES.length], { shadow: false });
    }
  });
}

function wallScreen(parent, item) {
  const { g, left, width, face } = panel(parent, item, DARK, SCREEN_OFF, { glow: true });
  const chartWidth = width - 0.3;
  const bar = chartWidth / BARS.length;
  const chartHeight = item.height - 0.42;
  BARS.forEach((share, index) => {
    box(g, [bar - 0.05, chartHeight * share, 0.006], [left + 0.15 + index * bar, item.y + 0.14, face + 0.01], BAR_COLORS[index % BAR_COLORS.length], { glow: true });
  });
  box(g, [chartWidth * 0.45, 0.05, 0.006], [left + 0.15, item.y + item.height - 0.2, face + 0.01], WHITE, { glow: true });
  box(g, [0.1, 0.05, 0.006], [left + width - 0.25, item.y + item.height - 0.2, face + 0.01], "#47e09b", { glow: true });
}

// The hands are in ambient/clock-hands.js, because they move.
function wallClock(parent, item) {
  const { g, face } = mounted(parent, item);
  const radius = item.height / 2;
  const middle = item.y + radius;
  cyl(g, radius, 0.04, [0, middle, face - 0.04], DARK, { axis: "z" });
  cyl(g, radius - 0.04, 0.01, [0, middle, face], WHITE, { axis: "z", shadow: false });
  box(g, [0.04, 0.04, 0.008], [-0.02, middle - 0.02, face + 0.026], ACCENT, { shadow: false });
}

function poster(parent, item) {
  const art = POSTER_ART[item.art % POSTER_ART.length];
  const { g, left, width, face } = panel(parent, item, DARK, art.paper);
  const inner = { w: width - FRAME * 2, h: item.height - FRAME * 2 };
  for (const [color, x, y, w, h] of art.shapes) {
    box(g, [inner.w * w, inner.h * h, 0.006], [left + FRAME + inner.w * x, item.y + FRAME + inner.h * y, face + 0.01], color, { shadow: false });
  }
}

function dartboard(parent, item) {
  const { g, face } = mounted(parent, item);
  const radius = item.height / 2;
  DART_RINGS.forEach(([share, color], ring) => {
    cyl(g, radius * share, 0.02, [0, item.y + radius, face - 0.02 + ring * 0.004], color, { axis: "z", shadow: ring === 0 });
  });
}

export const WALL_DECOR = { kanbanBoard, wallScreen, wallClock, poster, dartboard };
