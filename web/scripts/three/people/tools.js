import { box, clump, cyl, group, THREE } from "../kit.js";

const WOOD = "#b98a54";
const IRON = "#4b5563";
const BRISTLES = "#d9b65c";
const BROOM_HEAD = "#8a4a3a";
const SACKCLOTH = "#a8814f";
const SACK_INSIDE = "#5c4326";
const CLOTH = "#7fb7e6";
const BOTTLE = "#5ab0e0";
const CAN_BLUE = "#3f86c9";
const WATER = "#8fd0ff";
const DUST = "#cbbfa8";
const HANDLE_LENGTH = 1.62;
const HANDLE = 0.04;
const RAKE_TEETH = 7;
const RAKE_WIDTH = 0.52;
const BROOM_WIDTH = 0.36;
const DROPS = 7;
const PUFFS = 5;

const UP = new THREE.Vector3(0, 1, 0);
const along = new THREE.Vector3();

function asFineDetail(part) {
  part.userData.isFineDetail = true;
  return part;
}

const handle = (tool, color) => box(tool, [HANDLE, HANDLE_LENGTH, HANDLE], [-HANDLE / 2, 0, -HANDLE / 2], color);

function buildRake(parent) {
  const rake = group(parent);
  handle(rake, WOOD);
  box(rake, [RAKE_WIDTH, 0.045, 0.05], [-RAKE_WIDTH / 2, 0.06, -0.025], IRON);
  for (let tooth = 0; tooth < RAKE_TEETH; tooth += 1) box(rake, [0.024, 0.1, 0.024], [-RAKE_WIDTH / 2 + (tooth * (RAKE_WIDTH - 0.024)) / (RAKE_TEETH - 1), -0.03, 0.012], IRON);
  return rake;
}

function buildBroom(parent) {
  const broom = group(parent);
  handle(broom, WOOD);
  box(broom, [BROOM_WIDTH, 0.07, 0.09], [-BROOM_WIDTH / 2, 0.17, -0.045], BROOM_HEAD);
  box(broom, [BROOM_WIDTH + 0.04, 0.19, 0.07], [-BROOM_WIDTH / 2 - 0.02, -0.02, -0.035], BRISTLES);
  return broom;
}

function buildSack(parent) {
  const sack = group(parent);
  const body = clump(sack, 0.42, [0, 0.2, 0], SACKCLOTH);
  cyl(sack, 0.15, 0.12, [0, 0.33, 0], SACKCLOTH);
  cyl(sack, 0.12, 0.02, [0, 0.445, 0], SACK_INSIDE, { shadow: false });
  return { sack, body };
}

function buildCan(parent) {
  const can = group(parent);
  box(can, [0.05, 0.03, 0.2], [-0.025, -0.015, -0.1], CAN_BLUE);
  for (const z of [-0.1, 0.07]) box(can, [0.05, 0.1, 0.03], [-0.025, -0.1, z], CAN_BLUE);
  box(can, [0.2, 0.2, 0.22], [-0.1, -0.29, -0.11], CAN_BLUE);
  const spout = group(can, 0, -0.24, 0.1);
  spout.rotation.x = 1;
  box(spout, [0.045, 0.27, 0.045], [-0.0225, 0, -0.0225], CAN_BLUE);
  box(spout, [0.11, 0.04, 0.11], [-0.055, 0.26, -0.055], CAN_BLUE);
  const mouth = group(spout, 0, 0.3, 0);
  return { can, mouth };
}

const smallBoxes = (parent, count, size, color) => Array.from({ length: count }, () => {
  const bit = group(parent);
  box(bit, [size, size, size], [-size / 2, -size / 2, -size / 2], color, { shadow: false });
  return bit;
});

export function buildWateringCan(root) {
  const prop = asFineDetail(group(root));
  return { prop, ...buildCan(prop), drops: smallBoxes(prop, DROPS, 0.035, WATER) };
}

export function buildStaffTools(root) {
  const garden = asFineDetail(group(root));
  const sweeping = asFineDetail(group(root));
  const cleaning = asFineDetail(group(root));
  const cloth = group(cleaning);
  box(cloth, [0.17, 0.15, 0.035], [-0.085, -0.075, 0], CLOTH);
  const bottle = group(cleaning);
  box(bottle, [0.08, 0.16, 0.08], [-0.04, -0.18, -0.04], BOTTLE);
  box(bottle, [0.04, 0.05, 0.13], [-0.02, -0.02, -0.03], IRON);
  return {
    garden: { prop: garden, rake: buildRake(garden), ...buildSack(garden) },
    sweeping: { prop: sweeping, broom: buildBroom(sweeping), puffs: smallBoxes(sweeping, PUFFS, 0.07, DUST) },
    cleaning: { prop: cleaning, cloth, bottle, spray: smallBoxes(cleaning, 4, 0.03, WATER) },
  };
}

// Lays a tool with a handle from its head to the grip and tells where along the handle each hand goes.
export function holdHandle(tool, head, grip) {
  along.set(grip.x - head.x, grip.y - head.y, grip.z - head.z);
  tool.position.set(head.x, head.y, head.z);
  tool.quaternion.setFromUnitVectors(UP, along.normalize());
  const direction = { x: along.x, y: along.y, z: along.z };
  return (fromGrip) => ({ x: grip.x - direction.x * fromGrip, y: grip.y - direction.y * fromGrip, z: grip.z - direction.z * fromGrip });
}
