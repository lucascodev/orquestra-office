import { HEADQUARTERS_PALETTE } from "../../data/headquarters-palette.js";
import { pickWith } from "../../domain/shared/seeded-random.js";
import { box, cyl, shade } from "../kit.js";

const { yard: COLORS } = HEADQUARTERS_PALETTE;
const GROUND = -0.1;
const BED_BORDER = 0.06;
const BED_HEIGHT = 0.16;
const SHRUB = "#4f8a3f";
const FLOWER = 0.1;
const FLOWER_EVERY = 0.24;
const POST_HEIGHT = 2.3;
const POST_WIDTH = 0.08;
const LAMP_REACH = 0.3;
const BASIN_HEIGHT = 0.32;
const BASIN_RIM = 0.14;
const COLUMN_HEIGHT = 0.6;
const BOWL_HEIGHT = 0.1;
const WATER_DEPTH = 0.02;
const BASIN_TOP = GROUND + BASIN_HEIGHT;
const BOWL_TOP = BASIN_TOP + COLUMN_HEIGHT + BOWL_HEIGHT;
export const FOUNTAIN_LEVELS = { basinWater: BASIN_TOP + WATER_DEPTH, bowlWater: BOWL_TOP + WATER_DEPTH };
const TIRE = "#1d1d22";
const WHEEL_RADIUS = 0.26;
const BIKE_LENGTH = 0.95;
const BIKE_FRAMES = ["#e85a3a", "#3a7fc4", "#e3c13b"];

function flowerBed(parent, { x, z, w, d }, random) {
  box(parent, [w, BED_HEIGHT, d], [x, GROUND, z], COLORS.stone);
  box(parent, [w - BED_BORDER * 2, BED_HEIGHT, d - BED_BORDER * 2], [x + BED_BORDER, GROUND + 0.02, z + BED_BORDER], COLORS.soil, { shadow: false });
  const top = GROUND + BED_HEIGHT + 0.02;
  for (let at = x + 0.16; at < x + w - 0.2; at += FLOWER_EVERY) {
    const depth = z + 0.12 + random() * (d - 0.34);
    const height = 0.1 + random() * 0.14;
    box(parent, [0.14, height, 0.14], [at - 0.02, top, depth - 0.02], shade(SHRUB, random() * 0.3), { shadow: false });
    box(parent, [FLOWER, FLOWER, FLOWER], [at, top + height, depth], pickWith(random, COLORS.flowers), { shadow: false });
  }
}

function lampPost(parent, { x, z }) {
  box(parent, [0.22, 0.1, 0.22], [x - 0.07, GROUND, z - 0.07], COLORS.asphalt);
  box(parent, [POST_WIDTH, POST_HEIGHT, POST_WIDTH], [x, GROUND, z], COLORS.asphalt);
  const top = GROUND + POST_HEIGHT;
  box(parent, [LAMP_REACH, 0.06, POST_WIDTH], [x, top, z], COLORS.asphalt);
  box(parent, [0.22, 0.05, 0.2], [x + LAMP_REACH - 0.06, top - 0.02, z - 0.06], COLORS.asphalt);
  box(parent, [0.16, 0.1, 0.14], [x + LAMP_REACH - 0.03, top - 0.12, z - 0.03], COLORS.lamp, { glow: true });
}

function fountain(parent, { x, z, radius }) {
  cyl(parent, radius, BASIN_HEIGHT, [x, GROUND, z], COLORS.stone);
  cyl(parent, radius - BASIN_RIM, WATER_DEPTH, [x, BASIN_TOP, z], COLORS.water, { shadow: false });
  cyl(parent, 0.12, COLUMN_HEIGHT, [x, BASIN_TOP, z], COLORS.stone);
  cyl(parent, 0.38, BOWL_HEIGHT, [x, BASIN_TOP + COLUMN_HEIGHT, z], shade(COLORS.stone, 0.12));
  cyl(parent, 0.3, WATER_DEPTH, [x, BOWL_TOP, z], COLORS.water, { shadow: false });
}

function bike(parent, x, z, color) {
  for (const wheelX of [x + WHEEL_RADIUS, x + BIKE_LENGTH - WHEEL_RADIUS]) {
    cyl(parent, WHEEL_RADIUS, 0.04, [wheelX, GROUND + WHEEL_RADIUS, z], TIRE, { axis: "z" });
    cyl(parent, WHEEL_RADIUS - 0.06, 0.042, [wheelX, GROUND + WHEEL_RADIUS, z - 0.001], COLORS.stone, { axis: "z", shadow: false });
  }
  const axle = GROUND + WHEEL_RADIUS;
  box(parent, [BIKE_LENGTH - WHEEL_RADIUS * 2, 0.05, 0.04], [x + WHEEL_RADIUS, axle + 0.24, z], color);
  box(parent, [0.05, 0.34, 0.04], [x + WHEEL_RADIUS + 0.12, axle, z], color);
  box(parent, [0.05, 0.44, 0.04], [x + BIKE_LENGTH - WHEEL_RADIUS - 0.04, axle, z], color);
  box(parent, [0.2, 0.05, 0.1], [x + WHEEL_RADIUS + 0.04, axle + 0.36, z - 0.03], TIRE);
  box(parent, [0.05, 0.05, 0.3], [x + BIKE_LENGTH - WHEEL_RADIUS - 0.04, axle + 0.44, z - 0.13], TIRE);
}

function bikeRack(parent, { x, z, w, d, bikes }) {
  box(parent, [w, 0.02, d], [x, GROUND, z], COLORS.path, { shadow: false });
  const gap = d / (bikes + 1);
  for (let slot = 0; slot <= bikes; slot += 1) {
    const hoopZ = z + gap * (slot + 0.5) - 0.02;
    for (const hoopX of [x + 0.15, x + 0.45]) box(parent, [0.04, 0.5, 0.04], [hoopX, GROUND, hoopZ], COLORS.pole);
    box(parent, [0.34, 0.04, 0.04], [x + 0.15, GROUND + 0.5, hoopZ], COLORS.pole);
  }
  for (let slot = 0; slot < bikes; slot += 1) bike(parent, x + 0.2, z + gap * (slot + 1), BIKE_FRAMES[slot % BIKE_FRAMES.length]);
}

export function buildGarden(parent, yard, random) {
  yard.flowerBeds.forEach((bed) => flowerBed(parent, bed, random));
  yard.lampPosts.forEach((post) => lampPost(parent, post));
  fountain(parent, yard.fountain);
  bikeRack(parent, yard.bikeRack);
}
