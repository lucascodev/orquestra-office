import { HEADQUARTERS_PALETTE } from "../../data/headquarters-palette.js";
import { themeById } from "../../data/themes.js";
import { levelsOf, rowOfBooks, SHELF_BOARD, SHELF_SIDE } from "../../domain/library/shelf-books.js";
import { hashOf, rng } from "../../domain/shared/seeded-random.js";
import { box, group, shade } from "../kit.js";
import { bankerLamp } from "./director-room.js";
import { facingGroup, rug, tableTop } from "./parts.js";

const { furniture: COLORS } = HEADQUARTERS_PALETTE;
const BOOK_COLORS = ["#b03a3a", "#2f6a5a", "#e3c13b", "#3a6ab0", "#8a4ab0", "#e8d9b8", "#a0522d", "#2b5a8a", "#47b85e", "#f07a4a"];
const PAGE = "#f4f1e6";
const CART_METAL = "#8a93a3";
const CART_WHEEL = "#2a2d36";
const SPINE_BAND = "#f4f1e6";
const PLATE_HEIGHT = 0.16;
const READING_RUG = { x: 28.1, z: 14.25, w: 3.4, d: 2.5, color: "#3f6b57" };
const LADDER = { x: 32.45, z: 13.56, w: 0.36, height: 1.9, rungs: 6 };

/** The colors of the books of a bookcase: those of the project's theme, or any when it holds the room's own books. */
export function bookColorsOf({ projectKey, theme }) {
  if (!projectKey) return BOOK_COLORS;
  const { rug, chair, desk, divider, items } = themeById(theme);
  return [rug, shade(rug, 0.25), shade(rug, -0.25), chair, desk, divider, items[0]];
}

/** One book standing with the spine to the front, centered on its own group so it can be turned and carried. */
export function buildBook(parent, { x, y, z, w, h, d, tone, hasBand }, colors) {
  const book = group(parent, x + w / 2, y + h / 2, z + d / 2);
  box(book, [w, h, d], [-w / 2, -h / 2, -d / 2], colors[Math.floor(tone * colors.length)], { shadow: false });
  if (hasBand) box(book, [w + 0.002, 0.03, 0.01], [-w / 2 - 0.001, h * 0.2, d / 2 - 0.005], SPINE_BAND, { shadow: false });
  return book;
}

function bookshelf(parent, item) {
  const wood = COLORS.bookshelf;
  box(parent, [item.w, item.height, 0.04], [item.x, 0, item.z], shade(wood, -0.2));
  for (const x of [item.x, item.x + item.w - SHELF_SIDE]) box(parent, [SHELF_SIDE, item.height, item.d], [x, 0, item.z], wood);
  box(parent, [item.w + 0.04, 0.05, item.d + 0.04], [item.x - 0.02, item.height, item.z - 0.02], shade(wood, 0.2));
  for (const y of levelsOf(item)) box(parent, [item.w, SHELF_BOARD, item.d], [item.x, y - SHELF_BOARD, item.z], wood);
}

export function namePlate(parent, { shelf, theme }) {
  box(parent, [shelf.w - 0.1, PLATE_HEIGHT, 0.05], [shelf.x + 0.05, shelf.height + 0.05, shelf.z + shelf.d - 0.05], themeById(theme).rug);
}

function bookCart(parent, item) {
  const { x, z, w, d, height } = item;
  for (const [legX, legZ] of [[x, z], [x + w - 0.04, z], [x, z + d - 0.04], [x + w - 0.04, z + d - 0.04]]) {
    box(parent, [0.04, height - 0.08, 0.04], [legX, 0.08, legZ], CART_METAL);
    box(parent, [0.06, 0.08, 0.06], [legX - 0.01, 0, legZ - 0.01], CART_WHEEL);
  }
  const random = rng(hashOf(item.id));
  for (const y of [0.2, height - 0.32]) {
    box(parent, [w, 0.04, d], [x, y, z], COLORS.readingTable);
    for (const book of rowOfBooks({ x: x + 0.07, y: y + 0.04, z: z + 0.08, w: w - 0.14 }, 0.3, random)) buildBook(parent, book, BOOK_COLORS);
  }
}

function openBook(parent, x, y, z) {
  box(parent, [0.34, 0.015, 0.24], [x, y, z], "#5a3a24", { shadow: false });
  box(parent, [0.15, 0.012, 0.21], [x + 0.015, y + 0.015, z + 0.015], PAGE, { shadow: false });
  box(parent, [0.15, 0.012, 0.21], [x + 0.175, y + 0.015, z + 0.015], "#ffffff", { shadow: false });
}

function readingTable(parent, item) {
  const wood = COLORS.readingTable;
  tableTop(parent, item, wood, shade(wood, -0.3));
  const y = item.height;
  bankerLamp(parent, item.x + 0.6, y, item.z + item.d / 2);
  bankerLamp(parent, item.x + item.w - 0.6, y, item.z + item.d / 2);
  openBook(parent, item.x + 0.95, y, item.z + 0.12);
  openBook(parent, item.x + 1.1, y, item.z + item.d - 0.36);
  BOOK_COLORS.slice(0, 3).forEach((color, i) => box(parent, [0.26, 0.05, 0.2], [item.x + item.w - 0.38 + i * 0.01, y + i * 0.05, item.z + 0.12], color));
}

function armchair(parent, item) {
  const { g, width, depth } = facingGroup(parent, item);
  const color = COLORS.armchair;
  const arm = 0.14;
  box(g, [width, 0.28, depth], [-width / 2, 0.05, -depth / 2], shade(color, -0.18));
  box(g, [width, 0.55, 0.2], [-width / 2, 0.33, -depth / 2], shade(color, -0.08));
  box(g, [width - arm * 2 - 0.04, 0.12, depth - 0.24], [-width / 2 + arm + 0.02, 0.33, -depth / 2 + 0.2], color);
  for (const x of [-width / 2, width / 2 - arm]) box(g, [arm, 0.26, depth], [x, 0.33, -depth / 2], shade(color, -0.25));
}

export const LIBRARY_DECOR = { bookshelf, bookCart, readingTable, armchair };

export function furnishLibrary(parent) {
  rug(parent, READING_RUG.x, READING_RUG.z, READING_RUG.w, READING_RUG.d, READING_RUG.color);
  const wood = shade(COLORS.bookshelf, 0.3);
  for (const x of [LADDER.x, LADDER.x + LADDER.w - 0.04]) box(parent, [0.04, LADDER.height, 0.04], [x, 0, LADDER.z], wood);
  for (let rung = 0; rung < LADDER.rungs; rung += 1) {
    box(parent, [LADDER.w, 0.03, 0.03], [LADDER.x, 0.25 + rung * (LADDER.height - 0.4) / (LADDER.rungs - 1), LADDER.z], wood, { shadow: false });
  }
}
