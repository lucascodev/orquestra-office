import { CONVIVENCE_CORNERS, HEADQUARTERS_WIDTH, RECEPTION_WATER_COOLER } from "../../data/headquarters-areas.js";
import { BUTTERFLIES, CLEANING_ROBOTS } from "../../data/headquarters-ambient.js";
import { GARDEN_POSTS } from "../../data/headquarters-garden.js";
import { NEUTRAL_ISLAND_THEME } from "../../data/headquarters-palette.js";
import { STAFF_ROUTINES } from "../../data/headquarters-routines.js";
import { MAP_MARGIN, YARD, YARD_DEPTH } from "../../data/headquarters-yard.js";
import { themeById } from "../../data/themes.js";
import { treesWithRaking } from "../ambient/garden-round.js";
import { podAt } from "../room/desk-islands.js";
import { atDepth } from "./facade-offsets.js";
import { PLAN } from "./headquarters-plan.js";
import { convivenceSlots, depthFor, FREE_ISLANDS, ISLAND_POD, ISLAND_RUG, ISLAND_SEATS, islandSlot, rowCountFor } from "./island-grid.js";
import { projectIslands } from "./project-islands.js";

const { hours, rounds } = STAFF_ROUTINES.gardener;
const GARDENER_SCHEDULE = { hours, ...rounds };
const CORNER_AREA = "work";
const COFFEE_COUNTER_KIND = "coffeeCounter";
const COFFEE_MUG = { dx: 0.5, dy: 0.12, dz: 0.55 };

function islandAt(index, owner) {
  const slot = islandSlot(index);
  const { desk, seats } = podAt(slot.x, slot.z, owner?.occupants ?? [], ISLAND_SEATS, ISLAND_POD);
  return {
    ...slot,
    projectKey: owner?.project.key ?? null,
    projectName: owner?.project.name ?? null,
    theme: owner ? themeById(owner.project.template) : NEUTRAL_ISLAND_THEME,
    desk,
    seats,
    rug: { x: slot.x + ISLAND_RUG.dx, z: slot.z + ISLAND_RUG.dz, w: ISLAND_RUG.w, d: ISLAND_RUG.d },
  };
}

function cornerDecor(slots) {
  return slots.flatMap((slot, corner) => CONVIVENCE_CORNERS[corner].map(({ dx, dz, ...item }, part) => ({
    id: `corner-${slot.index}-${part}`, areaId: CORNER_AREA, ...item, x: slot.x + dx, z: slot.z + dz,
  })));
}

function yardAt(depth) {
  const at = (item) => atDepth(item, depth);
  return {
    path: at(YARD.path),
    parking: at(YARD.parking),
    parkingStripes: YARD.parkingStripes.map(at),
    cars: YARD.cars.map(at),
    sign: { base: at(YARD.sign.base), block: at(YARD.sign.block), text: YARD.sign.text },
    flagpole: at(YARD.flagpole),
    trees: treesWithRaking(YARD.trees.map(at), GARDEN_POSTS.map(at), GARDENER_SCHEDULE),
    benches: YARD.benches.map(at),
    flowerBeds: YARD.flowerBeds.map(at),
    lampPosts: YARD.lampPosts.map(at),
    fountain: at(YARD.fountain),
    bikeRack: at(YARD.bikeRack),
    arrival: at(YARD.arrival),
    exit: at(YARD.exit),
  };
}

const steamSourcesIn = (decor) => decor.filter((item) => item.kind === COFFEE_COUNTER_KIND)
  .map(({ x, z, height }) => ({ x: x + COFFEE_MUG.dx, y: height + COFFEE_MUG.dy, z: z + COFFEE_MUG.dz }));

// The way from the base to the round and back is part of the lap, and it is the same one twice, so nothing falls there.
function robotAt(robot, at) {
  const base = at(robot.base);
  const [first, ...rest] = robot.path.map(at);
  return { ...robot, base, path: [{ x: base.x, z: base.z, isBareFloor: true }, first, ...rest, { ...first, isBareFloor: true }] };
}

export function layoutHeadquarters(projects) {
  const owned = projectIslands(projects);
  const rows = rowCountFor(owned.length);
  const depth = depthFor(rows);
  const at = (item) => atDepth(item, depth);
  const corners = convivenceSlots(rows, owned.length, CONVIVENCE_CORNERS.length);
  const receptionWater = corners.length > 0 ? [] : [RECEPTION_WATER_COOLER];
  const decor = [...[...PLAN.furniture, ...receptionWater].map(at), ...cornerDecor(corners)];
  return {
    size: { W: HEADQUARTERS_WIDTH, D: depth },
    rows,
    bounds: { minX: -MAP_MARGIN, maxX: HEADQUARTERS_WIDTH + MAP_MARGIN, minZ: -MAP_MARGIN, maxZ: depth + YARD_DEPTH },
    areas: PLAN.areas.map(at),
    walls: PLAN.walls.map(at),
    doors: PLAN.doors.map(at),
    decor,
    islands: Array.from({ length: owned.length + FREE_ISLANDS }, (_, index) => islandAt(index, owned[index])),
    corners,
    yard: yardAt(depth),
    ambient: { robots: CLEANING_ROBOTS.map((robot) => robotAt(robot, at)), butterflies: BUTTERFLIES.map(at), steamSources: steamSourcesIn(decor) },
  };
}
