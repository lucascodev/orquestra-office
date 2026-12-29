import { BATCH_SHELVES, BOOKS_PER_POST } from "../../data/headquarters-library.js";
import { dutyAt } from "../behavior/staff-rounds.js";
import { hashOf, rng } from "../shared/seeded-random.js";

export const BOOKS_PER_BATCH = BOOKS_PER_POST * 2;
const STAGES = 5;
const ROUND_MOVES = STAGES * BOOKS_PER_POST;
const LAY_MOVE = 4;
const LIFT_MOVE = 5;
const FIRST_RETURN_MOVE = 6;
// The hand goes to the book, the book moves, and the hand comes back.
const GRAB_UNTIL = 0.3;
const LET_GO_AT = 0.82;

const between0And1 = (value) => Math.min(1, Math.max(0, value));
const eased = (share) => share * share * (3 - 2 * share);

/** Which batch is on its way out and how many moves of its round are done, with the fraction of the one under way. */
export function bookClockAt(posts, seconds) {
  const { post, lap, workElapsed } = dutyAt(posts, seconds);
  const worked = workElapsed === null ? 0 : between0And1(workElapsed / post.workSeconds) * BOOKS_PER_POST;
  return { batch: lap * BATCH_SHELVES.length + post.batch, moves: post.stage * BOOKS_PER_POST + worked };
}

const movesOf = (order) => [
  { at: order, from: "shelf", to: "arm" },
  { at: LAY_MOVE, from: "arm", to: "table", isStack: true },
  { at: ROUND_MOVES + LIFT_MOVE, from: "table", to: "arm", isStack: true },
  { at: ROUND_MOVES + FIRST_RETURN_MOVE + BOOKS_PER_BATCH - 1 - order, from: "arm", to: "shelf" },
];

function handAt(share) {
  if (share < GRAB_UNTIL) return eased(share / GRAB_UNTIL);
  return share < LET_GO_AT ? 1 : 1 - eased((share - LET_GO_AT) / (1 - LET_GO_AT));
}

/**
 * Where one book of a batch is, "age" moves after the batch set out: "moved" goes from 0 at "from" to 1 at "to", and "held" says
 * how much of the way the hand has gone to it, null when nobody is touching it.
 */
export function bookPlaceAt(age, order) {
  const moves = movesOf(order);
  const last = moves.findLast(({ at }) => age > at);
  if (!last) return { from: "shelf", to: "shelf", moved: 1, held: null, isStack: false };
  const share = age - last.at;
  if (share >= 1) return { from: last.to, to: last.to, moved: 1, held: null, isStack: false };
  return { from: last.from, to: last.to, moved: eased(between0And1((share - GRAB_UNTIL) / (LET_GO_AT - GRAB_UNTIL))), held: handAt(share), isStack: Boolean(last.isStack) };
}

/** The batches with a book out of place: the one on its way out and the previous one, still on the table or on its way back. */
export const batchesOut = ({ batch, moves }) => [{ batch: batch - 1, age: moves + ROUND_MOVES }, { batch, age: moves }];

const shelvesOfBatch = (batch) => BATCH_SHELVES[((batch % BATCH_SHELVES.length) + BATCH_SHELVES.length) % BATCH_SHELVES.length];

/** The books of a batch in the order they are taken: some of those in reach of each of its two bookcases, null where there is none. */
export function booksOfBatch(batch, reachableByShelf) {
  return shelvesOfBatch(batch).flatMap((shelf) => {
    const reachable = [...(reachableByShelf[shelf] ?? [])];
    const random = rng(hashOf(`batch|${batch}|${shelf}`));
    return Array.from({ length: BOOKS_PER_POST }, () => reachable.splice(Math.floor(random() * reachable.length), 1)[0] ?? null);
  });
}
