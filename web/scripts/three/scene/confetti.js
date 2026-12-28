import { confettiPieceAt } from "../../domain/ambient/confetti.js";
import { box, group, THREE } from "../kit.js";
import { createMovingBatch } from "./moving-batch.js";

const BURSTS = 4;
const PIECES = 40;
const HIDDEN = 1e-4;
const COLORS = ["#ffcf4d", "#ff7a6b", "#5fd0a5", "#5aa9f0", "#c7a6ff"];

function buildPiece(parent, index) {
  const piece = group(parent);
  box(piece, [0.13, 0.014, 0.08], [-0.065, -0.007, -0.04], COLORS[index % COLORS.length], { shadow: false });
  return piece;
}

// A few bursts are built once and lent to whoever celebrates: with more people than that at the same time, the last ones go without.
export function createConfetti(scene) {
  const root = new THREE.Group();
  const bursts = Array.from({ length: BURSTS }, () => Array.from({ length: PIECES }, (_, index) => buildPiece(root, index)));
  const batch = createMovingBatch(root);
  batch.root.visible = false;
  scene.add(batch.root);

  function pose(piece, celebration, index) {
    const at = celebration ? confettiPieceAt(celebration.id, index, celebration.elapsedSeconds) : null;
    piece.scale.setScalar(Math.max(HIDDEN, at?.amount ?? 0));
    if (!at) return;
    piece.position.set(celebration.x + at.x, at.y, celebration.z + at.z);
    piece.rotation.set(at.tilt, at.turn, 0);
  }

  return function step(celebrations) {
    const isAnyone = celebrations.length > 0;
    if (!isAnyone && !batch.root.visible) return;
    batch.root.visible = isAnyone;
    bursts.forEach((pieces, burst) => pieces.forEach((piece, index) => pose(piece, celebrations[burst], index)));
    batch.refresh();
  };
}
