import { HEADQUARTERS_PALETTE } from "../../data/headquarters-palette.js";
import { box, cyl, group, shade } from "../kit.js";
import { cabinet, centerOf, DARK, facingGroup, mug, rug } from "./parts.js";

const { furniture: COLORS } = HEADQUARTERS_PALETTE;
const GOLD = "#e3c13b";
const PAPER = "#f4f1e6";
const SILVER = "#c9ced6";
const SCREEN_ON = "#bfe6ff";
const LAMP_GREEN = "#2f7d5b";
const ROPE = "#b03a3a";
const BOOKS = ["#b03a3a", "#2f6a5a", "#3a6ab0"];
const DESK_RUG = { x: 29.95, z: 8.35, w: 2.8, d: 4.3, color: "#8a3b44" };
const COUCH_RUG = { x: 26.2, z: 9.4, w: 2.5, d: 2.6, color: "#c8b28a" };
const DOOR_MAT = { x: 29, z: 8.2, w: 1, d: 0.5 };
const ROPE_POSTS = [{ x: 30.1, z: 12.45 }, { x: 31.8, z: 12.45 }];
const ROPE_POST_HEIGHT = 0.9;

export function bankerLamp(parent, x, y, z) {
  cyl(parent, 0.07, 0.02, [x, y, z], GOLD);
  box(parent, [0.025, 0.2, 0.025], [x - 0.012, y + 0.02, z - 0.012], GOLD);
  box(parent, [0.24, 0.07, 0.12], [x - 0.12, y + 0.2, z - 0.06], LAMP_GREEN);
  box(parent, [0.2, 0.012, 0.08], [x - 0.1, y + 0.19, z - 0.04], COLORS.floorLamp, { glow: true });
}

function executiveDesk(parent, item) {
  const wood = COLORS.executiveDesk;
  const top = 0.06;
  const pedestal = 0.55;
  const body = item.height - top;
  box(parent, [item.w + 0.08, top, item.d + 0.08], [item.x - 0.04, body, item.z - 0.04], shade(wood, 0.25));
  for (const x of [item.x, item.x + item.w - pedestal]) {
    box(parent, [pedestal, body, item.d], [x, 0, item.z], wood);
    for (const y of [0.22, 0.44]) box(parent, [pedestal - 0.08, 0.012, 0.01], [x + 0.04, y, item.z - 0.01], shade(wood, -0.3), { shadow: false });
  }
  box(parent, [item.w - pedestal * 2, body - 0.15, 0.05], [item.x + pedestal, 0.15, item.z + item.d - 0.05], shade(wood, -0.12));
  const y = item.height;
  box(parent, [0.42, 0.07, 0.05], [item.x + item.w / 2 - 0.21, y, item.z + item.d - 0.12], GOLD);
  box(parent, [0.34, 0.02, 0.24], [item.x + 0.92, y, item.z + 0.12], SILVER);
  box(parent, [0.34, 0.22, 0.015], [item.x + 0.92, y, item.z + 0.36], SILVER);
  box(parent, [0.3, 0.18, 0.006], [item.x + 0.94, y + 0.02, item.z + 0.354], SCREEN_ON, { glow: true });
  bankerLamp(parent, item.x + 0.3, y, item.z + 0.5);
  box(parent, [0.22, 0.012, 0.3], [item.x + 1.5, y, item.z + 0.2], PAPER, { shadow: false });
  box(parent, [0.22, 0.012, 0.3], [item.x + 1.54, y + 0.012, item.z + 0.24], "#ffffff", { shadow: false });
  cyl(parent, 0.04, 0.1, [item.x + 1.95, y, item.z + 0.25], DARK);
  mug(parent, item.x + 1.9, y, item.z + 0.6, "#ffffff");
}

function executiveChair(parent, item) {
  const { g, width } = facingGroup(parent, item);
  const leather = COLORS.executiveChair;
  box(g, [0.56, 0.04, 0.08], [-0.28, 0.03, -0.04], DARK);
  box(g, [0.08, 0.04, 0.56], [-0.04, 0.03, -0.28], DARK);
  cyl(g, 0.04, 0.32, [0, 0.06, 0], DARK);
  box(g, [width - 0.04, 0.1, 0.52], [-width / 2 + 0.02, 0.37, -0.26], leather);
  box(g, [width - 0.06, 0.82, 0.1], [-width / 2 + 0.03, 0.47, -0.34], leather);
  box(g, [width - 0.2, 0.16, 0.12], [-width / 2 + 0.1, 1.22, -0.35], shade(leather, 0.35));
  for (const x of [-width / 2 - 0.02, width / 2 - 0.04]) box(g, [0.06, 0.05, 0.34], [x, 0.62, -0.24], shade(leather, 0.6));
}

function credenza(parent, item) {
  const body = item.height - 0.08;
  cabinet(group(parent, item.x, 0, item.z), item.w, body, item.d, COLORS.credenza);
  const y = item.height;
  cyl(parent, 0.07, 0.03, [item.x + 0.3, y, item.z + 0.22], DARK);
  box(parent, [0.03, 0.1, 0.03], [item.x + 0.285, y + 0.03, item.z + 0.205], GOLD);
  cyl(parent, 0.08, 0.14, [item.x + 0.3, y + 0.13, item.z + 0.22], GOLD);
  BOOKS.forEach((color, i) => box(parent, [0.07, 0.24 - i * 0.03, 0.2], [item.x + 0.8 + i * 0.08, y, item.z + 0.12], color));
  cyl(parent, 0.06, 0.02, [item.x + 1.5, y, item.z + 0.22], DARK);
  box(parent, [0.02, 0.08, 0.02], [item.x + 1.49, y + 0.02, item.z + 0.21], DARK);
  box(parent, [0.2, 0.2, 0.2], [item.x + 1.4, y + 0.1, item.z + 0.12], "#3a7fc4");
  box(parent, [0.1, 0.08, 0.205], [item.x + 1.43, y + 0.18, item.z + 0.118], "#47b85e", { shadow: false });
  box(parent, [0.24, 0.2, 0.03], [item.x + 1.85, y, item.z + 0.2], DARK);
  box(parent, [0.2, 0.16, 0.006], [item.x + 1.87, y + 0.02, item.z + 0.23], "#e8d9b8", { shadow: false });
}

function couch(parent, item) {
  const { g, width, depth } = facingGroup(parent, item);
  const color = COLORS.couch;
  const arm = 0.2;
  const back = 0.25;
  box(g, [width, 0.3, depth], [-width / 2, 0.06, -depth / 2], shade(color, -0.15));
  box(g, [width, 0.5, back], [-width / 2, 0.36, -depth / 2], shade(color, -0.08));
  const cushion = (width - arm * 2) / 2;
  for (let i = 0; i < 2; i += 1) box(g, [cushion - 0.04, 0.14, depth - back - 0.05], [-width / 2 + arm + i * cushion + 0.02, 0.36, -depth / 2 + back], color);
  for (const x of [-width / 2, width / 2 - arm]) box(g, [arm, 0.28, depth], [x, 0.36, -depth / 2], shade(color, -0.22));
  box(g, [0.36, 0.28, 0.12], [-width / 2 + arm + 0.08, 0.5, -depth / 2 + back], GOLD);
}

function roundTable(parent, item) {
  const [cx, cz] = centerOf(item);
  cyl(parent, item.w / 2, 0.04, [cx, item.height - 0.04, cz], COLORS.roundTable);
  cyl(parent, 0.04, item.height - 0.04, [cx, 0, cz], DARK);
  cyl(parent, 0.2, 0.03, [cx, 0, cz], DARK);
  box(parent, [0.26, 0.012, 0.2], [cx - 0.2, item.height, cz - 0.1], "#3a6ab0", { shadow: false });
  mug(parent, cx + 0.16, item.height, cz + 0.1, "#e85a3a");
}

export function floorLamp(parent, item) {
  const [cx, cz] = centerOf(item);
  cyl(parent, 0.14, 0.03, [cx, 0, cz], DARK);
  box(parent, [0.035, item.height - 0.3, 0.035], [cx - 0.017, 0.03, cz - 0.017], "#555a66");
  cyl(parent, 0.17, 0.28, [cx, item.height - 0.3, cz], COLORS.floorLamp, { glow: true });
}

export const DIRECTOR_ROOM_DECOR = { executiveDesk, executiveChair, credenza, couch, roundTable, floorLamp };

export function furnishDirectorRoom(parent) {
  for (const { x, z, w, d, color } of [DESK_RUG, COUCH_RUG]) rug(parent, x, z, w, d, color);
  box(parent, [DOOR_MAT.w, 0.012, DOOR_MAT.d], [DOOR_MAT.x, 0, DOOR_MAT.z], DARK, { shadow: false });
  for (const post of ROPE_POSTS) {
    cyl(parent, 0.1, 0.03, [post.x, 0, post.z], GOLD);
    cyl(parent, 0.03, ROPE_POST_HEIGHT, [post.x, 0, post.z], GOLD);
  }
  const [first, last] = ROPE_POSTS;
  box(parent, [last.x - first.x, 0.04, 0.04], [first.x, ROPE_POST_HEIGHT - 0.14, first.z - 0.02], ROPE);
}
