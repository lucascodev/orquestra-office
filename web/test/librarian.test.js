import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { LIBRARIAN } from "../scripts/data/headquarters-library.js";
import { headquartersSpots } from "../scripts/domain/headquarters/headquarters-spots.js";
import { layoutHeadquarters } from "../scripts/domain/headquarters/headquarters-layout.js";
import { batchesOut, bookClockAt, bookPlaceAt, BOOKS_PER_BATCH, booksOfBatch } from "../scripts/domain/library/book-round.js";
import { booksOfShelf, reachableBooks } from "../scripts/domain/library/shelf-books.js";

const layout = layoutHeadquarters({});
const { posts } = headquartersSpots(layout).staff.find(({ id }) => id === LIBRARIAN.id);
const roundSeconds = posts.reduce((sum, { seconds }) => sum + seconds, 0);
const shelves = layout.decor.filter(({ kind }) => kind === "bookshelf").map((shelf) => ({ shelf, projectKey: null }));
const reachable = shelves.map((shown) => reachableBooks(shown.shelf, booksOfShelf(shown)));
const STEP = 0.1;

const whereabouts = (seconds) => batchesOut(bookClockAt(posts, seconds)).flatMap(({ batch, age }) => Array.from({ length: BOOKS_PER_BATCH }, (_, order) => ({ batch, order, ...bookPlaceAt(age, order) })));

describe("the librarian's books", () => {
  it("never jump: each one leaves from where the last move left it, and is back on the shelf before its batch is forgotten", () => {
    const lastPlace = new Map();
    for (let seconds = 0; seconds < roundSeconds * 3; seconds += STEP) {
      const now = whereabouts(seconds);
      const present = new Set(now.map(({ batch, order }) => `${batch}|${order}`));
      for (const [key, place] of lastPlace) if (!present.has(key)) assert.equal(place, "shelf", key);
      lastPlace.clear();
      for (const { batch, order, to, moved } of now) if (moved === 1) lastPlace.set(`${batch}|${order}`, to);
    }
  });

  it("go through the hand one at a time, or as the whole stack at the table", () => {
    for (let seconds = 0; seconds < roundSeconds; seconds += STEP) {
      const held = whereabouts(seconds).filter(({ held: hand }) => hand !== null);
      assert.ok(held.length <= 1 || (held.length === BOOKS_PER_BATCH && held.every(({ isStack }) => isStack)), `${held.length} at ${seconds}`);
    }
  });

  it("start on the shelf, visit the arm and the table, and go back to the shelf", () => {
    const visited = [];
    for (let age = 0; age <= 20; age += STEP) {
      const { to } = bookPlaceAt(age, 0);
      if (visited.at(-1) !== to) visited.push(to);
    }
    assert.deepEqual(visited, ["shelf", "arm", "table", "arm", "shelf"]);
  });

  it("are different ones each time, in reach, and never shared by two batches that are out together", () => {
    const idsOf = (batch) => booksOfBatch(batch, reachable).map(({ id }) => id);
    for (let batch = 0; batch < 12; batch += 1) {
      assert.equal(new Set([...idsOf(batch), ...idsOf(batch + 1)]).size, BOOKS_PER_BATCH * 2);
    }
    assert.notDeepEqual(idsOf(0), idsOf(2));
  });

  it("are missing, not invented, when a project has fewer documents than she would take", () => {
    const [{ shelf }] = shelves;
    const books = booksOfShelf({ shelf, projectKey: "c:/demo/loja", docCount: 1 });
    assert.equal(books.length, 1);
    assert.equal(booksOfBatch(0, [reachableBooks(shelf, books), [], [], []]).filter(Boolean).length, 1);
  });

  it("stay put when motion is reduced", () => {
    assert.ok(whereabouts(null).every(({ held, from, to }) => held === null && from === to));
  });
});
