import { TABLE_STACKS } from "../../data/headquarters-library.js";
import { bookPlaceAt } from "../../domain/library/book-round.js";
import { THREE } from "../kit.js";

const PILE = { x: -0.15, y: 0.1, z: 0.37 };
const PILE_HAND = { x: -0.15, y: 0.03, z: 0.33 };
const HANDS_DOWN = { left: { x: -0.29, y: -0.07, z: 0.08 }, right: { x: 0.29, y: -0.07, z: 0.08 } };
// A book comes straight out of its place before it is turned and lowered onto the pile.
const PULLED_OUT = 0.34;
const PULL_SHARE = 0.35;
const SPINE_GRIP = 0.16;
const SIDE_GRIP = 0.17;
const STACK_ARC = 0.12;
const SHELF_LEAN = 0.14;
const TABLE_LEAN = 0.52;
const HALF_TURN = Math.PI;
const LYING = Math.PI / 2;
const TABLE_YAW = Math.PI / 2 + HALF_TURN;
const UP = new THREE.Vector3(0, 1, 0);

const lerp = (from, to, share) => from + (to - from) * share;
const mix = (a, b, share) => ({ x: lerp(a.x, b.x, share), y: lerp(a.y, b.y, share), z: lerp(a.z, b.z, share) });
const between0And1 = (value) => Math.min(1, Math.max(0, value));
const turned = (yaw, roll) => new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, roll, "YXZ"));

const UPRIGHT = turned(0, 0);
const ON_THE_TABLE = turned(TABLE_YAW, LYING);

function toWorld(person, { x, y, z }) {
  return new THREE.Vector3(x, y, z).applyAxisAngle(UP, person.root.rotation.y).add(person.root.position);
}
function toPerson(person, point) {
  return new THREE.Vector3(point.x, point.y, point.z).sub(person.root.position).applyAxisAngle(UP, -person.root.rotation.y);
}

// How high the middle of a book lies in the stack of its batch.
function heightInStack(books, order) {
  const below = books.slice(0, order).reduce((sum, book) => sum + (book?.w ?? 0), 0);
  return below + books[order].w / 2;
}

function restingPlace(name, { person, batch, books, order }) {
  const book = books[order];
  if (name === "shelf") return { at: { x: book.x + book.w / 2, y: book.y + book.h / 2, z: book.z + book.d / 2 }, turn: UPRIGHT };
  const height = heightInStack(books, order);
  if (name === "table") {
    const stack = TABLE_STACKS[Math.abs(batch) % TABLE_STACKS.length];
    return { at: { ...stack, y: stack.y + height }, turn: ON_THE_TABLE };
  }
  return { at: toWorld(person, { ...PILE, y: PILE.y + height }), turn: turned(person.root.rotation.y + HALF_TURN, LYING) };
}

// "away" goes from 0 on the shelf to 1 on the pile, whichever way the book is going.
function betweenShelfAndPile(shelf, pile, away) {
  const front = { ...shelf.at, z: shelf.at.z + PULLED_OUT };
  if (away < PULL_SHARE) return { at: mix(shelf.at, front, away / PULL_SHARE), turn: shelf.turn, carried: 0 };
  const carried = (away - PULL_SHARE) / (1 - PULL_SHARE);
  return { at: mix(front, pile.at, carried), turn: shelf.turn.clone().slerp(pile.turn, between0And1(carried * 1.4)), carried };
}

function placeOf(move, context) {
  const from = restingPlace(move.from, context);
  if (move.from === move.to) return { ...from, carried: 0 };
  const to = restingPlace(move.to, context);
  if (move.isStack) {
    const at = mix(from.at, to.at, move.moved);
    return { at: { ...at, y: at.y + Math.sin(move.moved * Math.PI) * STACK_ARC }, turn: from.turn.clone().slerp(to.turn, move.moved), carried: 0 };
  }
  return move.from === "shelf" ? betweenShelfAndPile(from, to, move.moved) : betweenShelfAndPile(to, from, 1 - move.moved);
}

function handsOnBook(person, move, place) {
  const at = toPerson(person, place.at);
  const grip = mix({ x: 0, y: 0, z: -SPINE_GRIP }, { x: SIDE_GRIP, y: 0.02, z: 0 }, place.carried);
  const target = { x: at.x + grip.x, y: at.y + grip.y, z: at.z + grip.z };
  return { left: PILE_HAND, right: mix(HANDS_DOWN.right, target, move.held), lean: SHELF_LEAN * move.held };
}

function handsOnStack(person, move, place) {
  const at = toPerson(person, place.at);
  const isPileOnArm = move.moved < 0.5 ? move.from === "arm" : move.to === "arm";
  const side = (sign) => ({ x: at.x + sign * SIDE_GRIP, y: at.y, z: at.z - 0.06 });
  const onTheTable = move.from === "arm" ? move.moved : 1 - move.moved;
  return {
    left: mix(isPileOnArm ? PILE_HAND : HANDS_DOWN.left, side(-1), move.held),
    right: mix(HANDS_DOWN.right, side(1), move.held),
    lean: TABLE_LEAN * move.held * onTheTable,
  };
}

/**
 * Where every book out of its place is and where the hands of whoever handles them go, measured from the hips; the hands are
 * null when the arms are free.
 */
export function carryBooks({ person, batches }) {
  const placed = [];
  let hands = null;
  for (const { batch, age, books } of batches) {
    books.forEach((book, order) => {
      if (!book) return;
      const move = bookPlaceAt(age, order);
      const place = placeOf(move, { person, batch, books, order });
      placed.push({ batch, order, ...place });
      if (move.held !== null) hands = move.isStack ? handsOnStack(person, move, place) : handsOnBook(person, move, place);
      else if (move.to === "arm") hands ??= { left: PILE_HAND, right: null, lean: 0 };
    });
  }
  return { placed, hands };
}
