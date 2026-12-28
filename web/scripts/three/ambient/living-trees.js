import { TREE_SPECIES } from "../../data/headquarters-trees.js";
import { swayAt } from "../../domain/ambient/breeze.js";
import { createLeafFall } from "../../domain/ambient/leaf-fall.js";
import { hashOf, pickWith, rng } from "../../domain/shared/seeded-random.js";
import { box, clump, cone, cyl, group, shade, trunk } from "../kit.js";

const GROUND = -0.1;
const SOIL = "#6a4d36";
const GRASS = ["#7fb35a", "#5f9447"];
const TUFT_COUNT = 5;
const LEAVES_IN_VIEW = 18;
const LEAVES_OUT_OF_VIEW = 3;
const LEAF_SIZE = [0.09, 0.012, 0.06];
const BRANCH_LEAN = 0.6;
const CROWN_SHARE = 0.75;
const ABOVE_GRASS = 0.02;
const TILT = 0.7;
const HIDDEN = 1e-4;

function scattered(random, from, to) {
  const angle = random() * Math.PI * 2;
  const reach = from + random() * (to - from);
  return { x: Math.cos(angle) * reach, z: Math.sin(angle) * reach };
}

function foot(parent, random) {
  cyl(parent, 0.34, 0.03, [0, 0, 0], SOIL, { shadow: false });
  for (let tuft = 0; tuft < TUFT_COUNT; tuft += 1) {
    const { x, z } = scattered(random, 0.24, 0.38);
    box(parent, [0.04, 0.1 + random() * 0.1, 0.04], [x, 0, z], pickWith(random, GRASS), { shadow: false });
  }
}

function trunkOf(parent, { color, height, radius, marks }, hasBranches) {
  trunk(parent, radius, height, [0, 0, 0], color);
  trunk(parent, radius * 1.5, height * 0.12, [0, 0, 0], shade(color, -0.12));
  if (marks) for (let mark = 1; mark <= 4; mark += 1) box(parent, [radius * 1.1, 0.025, 0.02], [mark % 2 ? -radius * 0.4 : -radius * 0.8, height * mark * 0.17, radius * 0.72], marks, { shadow: false });
  if (!hasBranches) return;
  for (const side of [-1, 1]) {
    const branch = group(parent, 0, height * 0.62, 0, side * 0.5);
    branch.rotation.z = side * BRANCH_LEAN;
    trunk(branch, radius * 0.55, height * 0.45, [0, 0, 0], color);
  }
}

function crownOf(parent, { leaves, clumps = [], tiers = [] }, random) {
  for (const { x, y, z, span, tone } of clumps) {
    const mesh = clump(parent, span * (0.94 + random() * 0.12), [x, y, z], shade(leaves, tone));
    mesh.scale.y *= 0.86;
    mesh.rotation.set(random() * Math.PI, random() * Math.PI, 0);
  }
  tiers.forEach(({ y, radius, height, tone }, tier) => {
    cone(parent, radius, height, [0, y, 0], shade(leaves, tone)).rotation.y = tier * 0.6;
  });
}

const topOf = ({ clumps = [], tiers = [] }) => Math.max(...clumps.map(({ y }) => y), ...tiers.map(({ y }) => y));

const dividedBy = ({ x, z }, size) => ({ x: x / size, z: z / size });
// The tree is drawn scaled by its size, and the pile and the sack are measured on the floor.
const scaledDown = (raking, size) => raking && { ...raking, pile: dividedBy(raking.pile, size), sack: dividedBy(raking.sack, size) };

function looseLeaves(parent, { id, species, raking, random }) {
  const leafAt = createLeafFall({ id, height: topOf(species) * CROWN_SHARE, raking });
  return Array.from({ length: raking ? LEAVES_IN_VIEW : LEAVES_OUT_OF_VIEW }, (_, index) => {
    const leaf = group(parent);
    box(leaf, LEAF_SIZE, [-LEAF_SIZE[0] / 2, 0, -LEAF_SIZE[2] / 2], pickWith(random, species.litter), { shadow: false });
    return (seconds) => {
      const at = leafAt(index, seconds);
      leaf.scale.setScalar(Math.max(HIDDEN, at?.amount ?? 0));
      if (!at) return;
      leaf.position.set(at.x, at.y + ABOVE_GRASS, at.z);
      leaf.rotation.set(at.y > 0 ? Math.sin(at.turn) * TILT : 0, at.turn, 0);
    };
  });
}

function buildTree(parent, { x, z, species: speciesId, size, raking }) {
  const species = TREE_SPECIES[speciesId];
  const random = rng(hashOf(`tree|${x}|${speciesId}|${size}`));
  const root = group(parent, x, GROUND, z);
  root.scale.setScalar(size);
  foot(root, random);
  const wood = group(root, 0, 0, 0, random() * Math.PI * 2);
  trunkOf(wood, species.trunk, Boolean(species.clumps));
  const crown = group(wood);
  crownOf(crown, species, random);
  const leaves = looseLeaves(root, { id: `${x}|${z}`, species, raking: scaledDown(raking, size), random });
  const offset = random();
  return (seconds) => {
    const lean = swayAt(offset, seconds);
    crown.rotation.set(lean.x, 0, lean.z);
    leaves.forEach((step) => step(seconds));
  };
}

export function buildLivingTrees(parent, { trees }) {
  const steps = trees.map((tree) => buildTree(parent, tree));
  return (seconds) => steps.forEach((step) => step(seconds));
}
