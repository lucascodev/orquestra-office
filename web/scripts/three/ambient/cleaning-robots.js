import { DIRT_KINDS, ROBOT_RADIUS } from "../../data/headquarters-ambient.js";
import { createCleaningRound } from "../../domain/ambient/cleaning-round.js";
import { createRobotDrive } from "../../domain/ambient/robot-drive.js";
import { robotObstaclesOf } from "../../domain/ambient/robot-obstacles.js";
import { FACING } from "../../domain/headquarters/facing.js";
import { hashOf, pickWith, rng } from "../../domain/shared/seeded-random.js";
import { box, cyl, group, shade } from "../kit.js";

const LAWN_Y = -0.1;
const BODY = "#2b2f3a";
const BODY_TOP = "#4a5060";
const BRUSH = "#c9ced6";
const BRUSH_TURNS_PER_SECOND = 1.6;
const MOWER_BODY = "#e8703a";
const TIRE = "#1d1d22";
const BASE = "#3a4150";
const CHARGER = "#eef1f5";
const WARNING = "#ff5a4a";
const WARNING_Y = { vacuum: 0.14, mower: 0.26 };
const GONE = 1e-4;
const CLEAN = { x: 0, z: 0, turn: 0, size: 1, amount: 0 };

function sideBrush(parent, x) {
  const brush = group(parent, x, 0.012, ROBOT_RADIUS * 0.72);
  for (const turn of [0, Math.PI / 2]) box(group(brush, 0, 0, 0, turn), [0.17, 0.008, 0.016], [-0.085, 0, -0.008], BRUSH, { shadow: false });
  return brush;
}

function vacuum(parent, light) {
  cyl(parent, ROBOT_RADIUS, 0.08, [0, 0.015, 0], BODY);
  cyl(parent, ROBOT_RADIUS * 0.88, 0.012, [0, 0.095, 0], BODY_TOP, { shadow: false });
  cyl(parent, 0.065, 0.04, [0, 0.1, -0.03], BODY);
  box(parent, [0.1, 0.012, 0.03], [-0.05, 0.106, 0.1], light, { glow: true });
  return [sideBrush(parent, -ROBOT_RADIUS * 0.66), sideBrush(parent, ROBOT_RADIUS * 0.66)];
}

function mower(parent, light) {
  box(parent, [0.36, 0.14, 0.5], [-0.18, 0.06, -0.25], MOWER_BODY);
  box(parent, [0.26, 0.06, 0.32], [-0.13, 0.2, -0.2], shade(MOWER_BODY, -0.25));
  box(parent, [0.3, 0.04, 0.03], [-0.15, 0.12, 0.25], light, { glow: true });
  for (const x of [-0.21, 0.17]) for (const z of [-0.2, 0.08]) box(parent, [0.05, 0.14, 0.14], [x, 0, z], TIRE);
  return [];
}

const BODIES = { vacuum: { build: vacuum, floorY: 0 }, mower: { build: mower, floorY: LAWN_Y } };

// The charger stands behind the robot, against the wall, over a thin plate the robot parks on.
function buildBase(parent, { base: { x, z, faces }, light }, floorY) {
  const base = group(parent, x, floorY, z, FACING[faces]);
  box(base, [0.4, 0.012, 0.46], [-0.2, 0, -0.26], BASE, { shadow: false });
  box(base, [0.3, 0.2, 0.05], [-0.15, 0, -0.28], CHARGER);
  box(base, [0.12, 0.02, 0.006], [-0.06, 0.14, -0.23], light, { glow: true });
}

// Each bit is there by itself, so a pile grows bit by bit instead of swelling.
function dirtPile(parent, kind, random) {
  const { pieces, size: [w, h, d], spread, colors } = DIRT_KINDS[kind];
  return Array.from({ length: pieces }, () => {
    const angle = random() * Math.PI * 2;
    const reach = Math.sqrt(random()) * spread;
    const grown = 0.7 + random() * 0.6;
    const bit = group(parent, Math.cos(angle) * reach, 0.016, Math.sin(angle) * reach, random() * Math.PI);
    box(bit, [w * grown, h * grown, d * grown], [-w / 2, 0, -d / 2], pickWith(random, colors), { shadow: false });
    return bit;
  });
}

function buildRobot(parent, robot, obstacles) {
  const { id, kind, light, dirt, speed } = robot;
  const { build, floorY } = BODIES[kind];
  const round = createCleaningRound(robot);
  const driveTo = createRobotDrive({ speed, facing: FACING[robot.base.faces], round, obstacles });
  buildBase(parent, robot, floorY);
  const machine = group(parent, 0, floorY);
  const brushes = build(machine, light);
  const warning = group(machine, 0, WARNING_Y[kind], 0);
  cyl(warning, 0.05, 0.02, [0, 0, 0], WARNING, { glow: true });
  const random = rng(hashOf(`dirt|${id}`));
  const piles = dirt.map((dirtKind) => {
    const pile = group(parent, 0, floorY);
    return { pile, bits: dirtPile(pile, dirtKind, random) };
  });

  function showDirt(seconds, at) {
    piles.forEach(({ pile, bits }, entry) => {
      const { x, z, turn, size, amount } = seconds === null ? CLEAN : round.dirtAt(entry, seconds, at);
      pile.position.set(x, floorY, z);
      pile.rotation.y = turn;
      pile.scale.setScalar(size);
      bits.forEach((bit, index) => bit.scale.setScalar(Math.min(1, Math.max(GONE, amount * bits.length - index))));
    });
  }

  return (seconds, people) => {
    const at = seconds === null ? { ...robot.base, heading: FACING[robot.base.faces], isWaiting: false } : driveTo(seconds, people);
    const isCleaning = seconds !== null && at.travelled < round.lap;
    machine.position.set(at.x, floorY, at.z);
    machine.rotation.y = at.heading;
    warning.scale.setScalar(at.isWaiting ? 1 : GONE);
    if (isCleaning) brushes.forEach((brush) => { brush.rotation.y = ((seconds * BRUSH_TURNS_PER_SECOND) % 1) * Math.PI * 2; });
    showDirt(seconds, at);
  };
}

export function buildCleaningRobots(parent, layout) {
  const obstacles = robotObstaclesOf(layout);
  const steps = layout.ambient.robots.map((robot) => buildRobot(parent, robot, obstacles));
  return (seconds, { people }) => steps.forEach((step) => step(seconds, people));
}
