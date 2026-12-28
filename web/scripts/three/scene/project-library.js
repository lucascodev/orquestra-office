import { batchesOut, bookClockAt, booksOfBatch } from "../../domain/library/book-round.js";
import { booksOfShelf, reachableBooks } from "../../domain/library/shelf-books.js";
import { bookColorsOf, buildBook, namePlate } from "../furniture/library.js";
import { box, group, THREE } from "../kit.js";
import { carryBooks } from "./carried-books.js";
import { createMovingBatch } from "./moving-batch.js";
import { batchStatic } from "./static-batch.js";

const TARGET_COLOR = "#000000";

function buildTargets(shelves) {
  const targets = new THREE.Group();
  // Never drawn, only hit by the pointer.
  targets.visible = false;
  for (const { shelf, projectKey } of shelves) {
    box(targets, [shelf.w, shelf.height, shelf.d], [shelf.x, 0, shelf.z], TARGET_COLOR).userData.bookcase = { projectKey };
  }
  targets.updateMatrixWorld(true);
  return targets;
}

const filledShelf = (shown) => {
  const books = booksOfShelf(shown);
  return { ...shown, books, colors: bookColorsOf(shown) };
};

function buildStandingBooks(filled, outIds) {
  const piece = new THREE.Group();
  for (const shown of filled) {
    for (const book of shown.books) if (!outIds.has(book.id)) buildBook(piece, book, shown.colors);
    if (shown.projectKey) namePlate(piece, shown);
  }
  return batchStatic(piece);
}

// Apart from the static room, because the books change with the projects and their documentation, and because the librarian
// takes some of them from the bookcases to the reading table and back.
export function createProjectLibrary(scene) {
  const root = group(scene);
  let targets = new THREE.Group();
  let signature = "";
  let filled = [];
  let standing = null;
  let carried = null;
  let shownBatch = null;

  function clear() {
    standing?.traverse((node) => {
      if (node.isInstancedMesh) node.dispose();
    });
    carried?.moving.dispose();
    root.clear();
  }

  function setOut(batch) {
    clear();
    shownBatch = batch;
    const reachable = filled.map(({ shelf, books }) => reachableBooks(shelf, books));
    const colorsOf = new Map(filled.flatMap(({ books, colors }) => books.map(({ id }) => [id, colors])));
    const byBatch = new Map([batch - 1, batch].map((number) => [number, booksOfBatch(number, reachable)]));
    const out = [...byBatch.values()].flat().filter(Boolean);
    const piece = new THREE.Group();
    const meshes = new Map([...byBatch].map(([number, books]) => [number, books.map((book) => book && buildBook(piece, book, colorsOf.get(book.id)))]));
    standing = buildStandingBooks(filled, new Set(out.map(({ id }) => id)));
    carried = { byBatch, meshes, moving: createMovingBatch(piece) };
    root.add(standing, carried.moving.root, targets);
  }

  function show(shelves) {
    const next = JSON.stringify(shelves);
    if (next === signature) return;
    signature = next;
    filled = shelves.map(filledShelf);
    targets = buildTargets(shelves);
    shownBatch = null;
  }

  const handling = (librarian, clock) => carryBooks({
    person: librarian, batches: batchesOut(clock).map((out) => ({ ...out, books: carried.byBatch.get(out.batch) })),
  });

  /** Before the librarian is posed: where the hands go. */
  function direct(librarian, posts, seconds) {
    const clock = bookClockAt(posts, seconds);
    if (clock.batch !== shownBatch) setOut(clock.batch);
    librarian.hands = handling(librarian, clock).hands;
  }

  /** After the librarian moved: the books go along. */
  function step(librarian, posts, seconds) {
    for (const { batch, order, at, turn } of handling(librarian, bookClockAt(posts, seconds)).placed) {
      const mesh = carried.meshes.get(batch)[order];
      mesh.position.set(at.x, at.y, at.z);
      mesh.quaternion.copy(turn);
    }
    carried.moving.refresh();
  }

  // The bookcase under the pointer, with a null project when it holds none; null away from them.
  const bookcaseAt = (raycaster) => raycaster.intersectObjects(targets.children, false)[0]?.object.userData.bookcase ?? null;

  return { show, direct, step, bookcaseAt };
}
