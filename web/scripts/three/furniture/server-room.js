import { HEADQUARTERS_PALETTE } from "../../data/headquarters-palette.js";
import { RACK_UNITS } from "../../domain/headquarters/project-servers.js";
import { box, cyl, shade } from "../kit.js";
import { DARK, facingGroup, HANDLE, METAL, mug, tableTop } from "./parts.js";

const { furniture: COLORS } = HEADQUARTERS_PALETTE;
const RACK_DOOR = "#12141a";
const RACK_FIRST_UNIT_Y = 0.17;
const LIGHTS_PER_UNIT = 2;
const RACK_LIGHTS = ["#47e09b", "#47e09b", "#ffd166", "#47e09b", "#4fb7e8"];
const STANDBY_LIGHT = "#ffb454";
const RACK_UNIT_TONES = ["#3b4152", "#343a4a", "#2f3545"];
const SCREEN_GREEN = "#47e09b";
const SCREEN_BLUE = "#4fb7e8";
const MEMORY_BAR = "#4fd6ff";
const FLOOR_GLOW = "#39d5ff";
const CABLES = ["#f2c94c", "#4fb7e8", "#e85a3a"];
const EXTINGUISHER = "#d23a2a";
const CABLE_TRAY = { x: 26.4, y: 2.1, z: 0.4, w: 5.1, d: 0.34 };
const FLOOR_STRIPS = [
  { x: 26.5, z: 1.3, w: 4.8, d: 0.05 },
  { x: 27.2, z: 2.2, w: 0.05, d: 2.4 },
];
const DOOR_MAT = { x: 29, z: 5.2, w: 1, d: 0.55 };
const EXTINGUISHER_AT = { x: 28.45, z: 5.6 };

const unitHeightOf = (item) => (item.height - 0.3) / RACK_UNITS;
const unitBottom = (item, unit) => RACK_FIRST_UNIT_Y + unit * unitHeightOf(item);

function serverRack(parent, item) {
  const { g, width, depth } = facingGroup(parent, item);
  const color = COLORS.serverRack;
  const front = depth / 2;
  box(g, [width, item.height, depth], [-width / 2, 0, -front], color);
  box(g, [width + 0.02, 0.04, depth + 0.02], [-width / 2 - 0.01, item.height, -front - 0.01], shade(color, -0.3), { shadow: false });
  box(g, [width - 0.1, item.height - 0.2, 0.01], [-width / 2 + 0.05, 0.12, front], RACK_DOOR, { shadow: false });
  for (let unit = 0; unit < RACK_UNITS; unit += 1) {
    box(g, [width - 0.18, unitHeightOf(item) - 0.05, 0.012], [-width / 2 + 0.09, unitBottom(item, unit), front + 0.008], RACK_UNIT_TONES[unit % RACK_UNIT_TONES.length], { shadow: false });
  }
  box(g, [0.03, 0.4, 0.03], [width / 2 - 0.08, item.height / 2 - 0.2, front + 0.02], HANDLE, { shadow: false });
}

export function rackLights(parent, item, isWanted) {
  const { g, width, depth } = facingGroup(parent, item);
  for (let light = 0; light < RACK_UNITS * LIGHTS_PER_UNIT; light += 1) {
    if (!isWanted(light)) continue;
    const unit = Math.floor(light / LIGHTS_PER_UNIT);
    const x = -width / 2 + 0.13 + (light % LIGHTS_PER_UNIT) * 0.08;
    box(g, [0.04, 0.035, 0.01], [x, unitBottom(item, unit) + 0.04, depth / 2 + 0.02], RACK_LIGHTS[light % RACK_LIGHTS.length], { glow: true });
  }
}

export function rackOfProject(parent, { rack, projectKey, color, units }) {
  const { g, width, depth } = facingGroup(parent, rack);
  const front = depth / 2 + 0.02;
  if (!projectKey) {
    box(g, [0.05, 0.05, 0.01], [-width / 2 + 0.13, unitBottom(rack, 0) + 0.04, front], STANDBY_LIGHT, { glow: true });
    return;
  }
  box(g, [width - 0.06, 0.1, 0.02], [-width / 2 + 0.03, rack.height - 0.1, front - 0.01], color, { glow: true });
  for (let unit = 0; unit < units; unit += 1) {
    box(g, [width - 0.5, 0.06, 0.012], [-width / 2 + 0.32, unitBottom(rack, unit) + 0.03, front], MEMORY_BAR, { glow: true });
  }
}

function coolingUnit(parent, item) {
  const color = COLORS.coolingUnit;
  box(parent, [item.w, item.height, item.d], [item.x, 0, item.z], color);
  const front = item.z + item.d;
  for (let slat = 0; slat < 6; slat += 1) {
    box(parent, [item.w - 0.2, 0.05, 0.012], [item.x + 0.1, 0.25 + slat * 0.14, front], shade(color, -0.35), { shadow: false });
  }
  box(parent, [0.3, 0.16, 0.012], [item.x + 0.12, item.height - 0.42, front], DARK, { shadow: false });
  box(parent, [0.22, 0.08, 0.006], [item.x + 0.16, item.height - 0.38, front + 0.012], SCREEN_BLUE, { glow: true });
  cyl(parent, 0.09, 0.45, [item.x + item.w - 0.25, item.height, item.z + 0.3], METAL);
}

function monitor(parent, x, y, z, screen) {
  box(parent, [0.18, 0.02, 0.14], [x + 0.21, y, z - 0.04], DARK);
  box(parent, [0.05, 0.14, 0.04], [x + 0.275, y + 0.02, z], DARK);
  box(parent, [0.6, 0.36, 0.04], [x, y + 0.12, z], DARK);
  box(parent, [0.54, 0.3, 0.01], [x + 0.03, y + 0.15, z + 0.04], screen, { glow: true });
  [[0.34, 0.36], [0.22, 0.3], [0.4, 0.24]].forEach(([length, at]) => {
    box(parent, [length, 0.022, 0.006], [x + 0.07, y + at, z + 0.05], shade(screen, 0.5), { glow: true });
  });
}

function consoleDesk(parent, item) {
  tableTop(parent, item, COLORS.consoleDesk, DARK);
  const y = item.height;
  monitor(parent, item.x + 0.12, y, item.z + 0.1, SCREEN_GREEN);
  monitor(parent, item.x + 0.86, y, item.z + 0.1, SCREEN_BLUE);
  box(parent, [0.44, 0.025, 0.15], [item.x + 0.62, y, item.z + 0.42], "#c9ced6");
  mug(parent, item.x + 1.45, y, item.z + 0.5, "#ffffff");
}

function powerCabinet(parent, item) {
  const color = COLORS.powerCabinet;
  box(parent, [item.w, item.height, item.d], [item.x, 0, item.z], color);
  const side = item.x - 0.01;
  box(parent, [0.012, item.height - 0.3, item.d - 0.16], [side, 0.15, item.z + 0.08], shade(color, -0.3), { shadow: false });
  for (let bar = 0; bar < 4; bar += 1) {
    box(parent, [0.012, 0.06, 0.12], [side - 0.008, item.height - 0.35, item.z + 0.14 + bar * 0.15], SCREEN_GREEN, { glow: true });
  }
  box(parent, [0.012, 0.1, 0.1], [side - 0.008, 0.45, item.z + 0.35], EXTINGUISHER, { shadow: false });
}

export const SERVER_ROOM_DECOR = { serverRack, coolingUnit, consoleDesk, powerCabinet };

export function furnishServerRoom(parent) {
  for (const strip of FLOOR_STRIPS) box(parent, [strip.w, 0.006, strip.d], [strip.x, 0, strip.z], FLOOR_GLOW, { glow: true });
  const tray = CABLE_TRAY;
  box(parent, [tray.w, 0.04, tray.d], [tray.x, tray.y, tray.z], METAL);
  CABLES.forEach((color, lane) => box(parent, [tray.w - 0.2, 0.035, 0.06], [tray.x + 0.1, tray.y + 0.04, tray.z + 0.05 + lane * 0.1], color, { shadow: false }));
  box(parent, [DOOR_MAT.w, 0.012, DOOR_MAT.d], [DOOR_MAT.x, 0, DOOR_MAT.z], DARK, { shadow: false });
  cyl(parent, 0.07, 0.38, [EXTINGUISHER_AT.x, 0, EXTINGUISHER_AT.z], EXTINGUISHER);
  cyl(parent, 0.03, 0.08, [EXTINGUISHER_AT.x, 0.38, EXTINGUISHER_AT.z], DARK);
}
