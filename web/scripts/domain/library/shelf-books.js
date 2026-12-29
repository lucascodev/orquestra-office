import { hashOf, rng } from "../shared/seeded-random.js";

export const SHELF_LEVELS = 5;
export const SHELF_BOARD = 0.04;
export const SHELF_SIDE = 0.05;
const SHELF_BOTTOM = 0.08;
const BOOK_DEPTH = 0.26;
const SIDE_GAP = 0.01;
const BACK_GAP = 0.08;
const BETWEEN_BOOKS = 0.008;
const GAP_CHANCE = 0.12;
const BAND_CHANCE = 0.4;
// Lower ones would take kneeling, and farther ones would take a longer arm.
const LOWEST_REACHED_LEVEL = 2;
const REACH = { from: -0.52, to: 0.06 };

const levelHeightOf = (shelf) => (shelf.height - SHELF_BOTTOM) / SHELF_LEVELS;
export const levelsOf = (shelf) => Array.from({ length: SHELF_LEVELS }, (_, level) => SHELF_BOTTOM + level * levelHeightOf(shelf));

/** Books side by side from "x" on until the row is full; "tone" picks the color from whatever palette the row is drawn with. */
export function rowOfBooks({ x, y, z, w }, height, random, { hasGaps = true, limit = Infinity } = {}) {
  const books = [];
  let at = x;
  while (books.length < limit) {
    const thickness = 0.055 + random() * 0.06;
    if (at + thickness > x + w) break;
    const isGap = hasGaps && random() < GAP_CHANCE;
    if (!isGap) books.push({ x: at, y, z, w: thickness - BETWEEN_BOOKS, h: height * (0.62 + random() * 0.3), d: BOOK_DEPTH, tone: random(), hasBand: random() < BAND_CHANCE });
    at += thickness;
  }
  return books;
}

/** One book per document from the top level down, or a bookcase full of the room's own books when it holds no project. */
export function booksOfShelf({ shelf, projectKey, docCount }) {
  const random = rng(hashOf(`books|${projectKey ?? shelf.id}`));
  const height = levelHeightOf(shelf) - SHELF_BOARD;
  const inside = { x: shelf.x + SHELF_SIDE + SIDE_GAP, z: shelf.z + BACK_GAP, w: shelf.w - (SHELF_SIDE + SIDE_GAP) * 2 };
  const books = [];
  levelsOf(shelf).map((y, level) => ({ y, level })).reverse().forEach(({ y, level }) => {
    const row = rowOfBooks({ ...inside, y }, height, random, projectKey ? { hasGaps: false, limit: docCount - books.length } : {});
    books.push(...row.map((book, place) => ({ ...book, id: `${shelf.id}|${level}|${place}`, level })));
  });
  return books;
}

export function reachableBooks(shelf, books) {
  const middle = shelf.x + shelf.w / 2;
  return books.filter(({ x, w, level }) => level >= LOWEST_REACHED_LEVEL && x + w / 2 > middle + REACH.from && x + w / 2 < middle + REACH.to);
}
