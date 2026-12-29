// The librarian's round. Each batch of books leaves two bookcases for the reading table, and the one that was already there,
// read by now, goes back to its own places. Two batches of posts, so that what goes out never shares a bookcase with what comes back.
export const BOOK_SECONDS = 2.8;
export const BOOKS_PER_POST = 2;
const POST_SECONDS = BOOK_SECONDS * BOOKS_PER_POST;

// Close enough to the bookcases for a hand to reach the back of a book.
const BY_THE_SHELVES_Z = 13.92;
const LIBRARY_AISLE = { x: 27.9, z: 14 };
const TABLE_END = { x: 28.22, z: 15.5 };
const AROUND_THE_TABLE_DETOUR = 1.5;

export const TABLE_STACKS = [{ x: 28.78, y: 0.75, z: 15.24 }, { x: 28.78, y: 0.75, z: 15.76 }];
// Bookcase numbers, from the door on.
export const BATCH_SHELVES = [[0, 2], [1, 3]];
const SHELF_POST_X = [27.5, 28.7, 29.9, 31.1];

const byShelf = (batch, stage, shelf) => ({
  batch, stage, x: SHELF_POST_X[shelf], z: BY_THE_SHELVES_Z, faces: "back", reaction: "handlingBooks", workSeconds: POST_SECONDS,
  access: { x: SHELF_POST_X[shelf], z: LIBRARY_AISLE.z }, detour: AROUND_THE_TABLE_DETOUR,
});
const atTable = (batch, stage) => ({
  batch, stage, ...TABLE_END, faces: "east", reaction: "handlingBooks", workSeconds: POST_SECONDS, access: LIBRARY_AISLE,
  approach: [{ x: LIBRARY_AISLE.x, z: TABLE_END.z }], detour: AROUND_THE_TABLE_DETOUR,
});

// Stages 0 and 1 take two books each, 2 swaps the stacks on the table, and 3 and 4 put away the previous batch from the top of the pile.
export const LIBRARIAN = {
  id: "librarian",
  tag: "biblioteca",
  posts: BATCH_SHELVES.flatMap(([first, second], batch) => {
    const [backFirst, backSecond] = BATCH_SHELVES[1 - batch];
    return [byShelf(batch, 0, first), byShelf(batch, 1, second), atTable(batch, 2), byShelf(batch, 3, backSecond), byShelf(batch, 4, backFirst)];
  }),
};
