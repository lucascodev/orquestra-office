import { buildButterflies } from "../ambient/butterflies.js";
import { buildCleaningRobots } from "../ambient/cleaning-robots.js";
import { buildClockHands } from "../ambient/clock-hands.js";
import { buildCoffeeSteam } from "../ambient/coffee-steam.js";
import { buildLivingFountain } from "../ambient/living-fountain.js";
import { buildLivingTrees } from "../ambient/living-trees.js";
import { buildNightWindows } from "../ambient/night-window.js";
import { buildWavingFlag } from "../ambient/waving-flag.js";
import { THREE } from "../kit.js";
import { createMovingBatch } from "./moving-batch.js";

const buildAll = (piece, layout) => [
  buildCleaningRobots(piece, layout),
  buildButterflies(piece, layout.ambient),
  buildCoffeeSteam(piece, layout.ambient),
  buildLivingFountain(piece, layout.yard),
  buildLivingTrees(piece, layout.yard),
  buildWavingFlag(piece, layout.yard),
  buildClockHands(piece, layout),
  buildNightWindows(piece, layout),
];

// Kept out of the static piece of the building, so that moving never rebuilds it.
export function createAmbientLife(scene) {
  let batch = null;
  let steps = [];

  /**
   * "seconds" is null when nothing may move. "around" is what the moving things look at: the hour, whether it is dark, and
   * where the people are.
   */
  function step(seconds, around) {
    steps.forEach((move) => move(seconds, around));
    batch.refresh();
  }

  function show(layout, around) {
    if (batch) {
      scene.remove(batch.root);
      batch.dispose();
    }
    const piece = new THREE.Group();
    steps = buildAll(piece, layout);
    batch = createMovingBatch(piece);
    scene.add(batch.root);
    step(null, around);
  }

  return { show, step };
}
