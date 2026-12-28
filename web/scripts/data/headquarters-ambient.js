// Coordinates as in headquarters-areas.js, plus "beyondFront", measured forward from the facade.

export const RACK_LIGHT_CYCLES = [
  { everySeconds: 1.1, offSeconds: 0.35 },
  { everySeconds: 1.7, offSeconds: 0.5 },
  { everySeconds: 2.9, offSeconds: 1.1 },
];

export const ROBOT_RADIUS = 0.22;

// "sway" is how far a robot may leave its path to reach dirt, on the side that starts at that point, without touching anything.
// On a side with "isBareFloor", which runs beside another one, nothing falls.
// "dirt" lists what gathers between one lap and the next; where and when is drawn again every time. A lap leaves the
// base, goes once round the path and ends on the base again, and "schedule" says when in the day that is. The base stands in a
// corner of its area, with its back to the wall, where nobody walks.
const ALL_DAY = [[0, 24]];
const DAYLIGHT = [[8, 17]];
export const CLEANING_ROBOTS = [
  {
    id: "corridor", kind: "vacuum", light: "#47e09b", speed: 0.6, schedule: { hours: ALL_DAY, everyMinutes: 12 },
    base: { x: 0.52, z: 6.36, faces: "east" },
    path: [{ x: 1, z: 6.55, sway: 0.25 }, { x: 31.8, z: 6.55, sway: 0 }, { x: 31.8, z: 7.5, sway: 0.22 }, { x: 1, z: 7.5, sway: 0 }],
    dirt: ["dust", "dust", "dust", "dust", "crumbs", "crumbs", "crumbs", "paper", "paper", "leaves", "leaves", "leaves", "coffee"],
  },
  {
    id: "pantry", kind: "vacuum", light: "#ffb454", speed: 0.45, schedule: { hours: ALL_DAY, everyMinutes: 15, offsetMinutes: 4 },
    base: { x: 7.5, z: 3.4, faces: "east" },
    path: [
      { x: 8.2, z: 4.72, sway: 0.08 }, { x: 13.2, z: 4.72, sway: 0.1 }, { x: 13.2, z: 2.45, sway: 0.1 }, { x: 10.2, z: 2.45, sway: 0 },
      { x: 10.2, z: 2.05, sway: 0.05 }, { x: 13.5, z: 2.05, isBareFloor: true }, { x: 13.3, z: 5.15, sway: 0.1 }, { x: 8.2, z: 5.15, sway: 0 },
    ],
    dirt: ["crumbs", "crumbs", "crumbs", "crumbs", "coffee", "coffee", "coffee", "dust"],
  },
  {
    id: "work", kind: "vacuum", light: "#5cb8ff", speed: 0.6, schedule: { hours: ALL_DAY, everyMinutes: 15, offsetMinutes: 9 },
    base: { x: 0.52, z: 8.46, faces: "east" },
    path: [{ x: 0.5, z: 12.85, sway: 0.4 }, { x: 15.3, z: 12.85, sway: 0.3 }, { x: 15.3, fromFront: 0.55, sway: 0.2 }, { x: 0.5, fromFront: 0.55, sway: 0.05 }],
    dirt: ["dust", "dust", "dust", "paper", "paper", "paper", "crumbs", "crumbs", "coffee", "leaves"],
  },
  {
    id: "reception", kind: "vacuum", light: "#c89bff", speed: 0.5, schedule: { hours: ALL_DAY, everyMinutes: 12, offsetMinutes: 6 },
    base: { x: 20.44, z: 8.44, faces: "front" },
    path: [{ x: 20.6, z: 13.3, sway: 0.4 }, { x: 24.4, z: 13.3, sway: 0.3 }, { x: 24.4, fromFront: 1.2, sway: 0.4 }, { x: 20.6, fromFront: 1.2, sway: 0.2 }],
    dirt: ["leaves", "leaves", "leaves", "dust", "dust", "paper"],
  },
  {
    id: "lawn", kind: "mower", light: "#ff6b5e", speed: 0.5, schedule: { hours: DAYLIGHT, everyMinutes: 30, offsetMinutes: 2 },
    base: { x: 0.5, beyondFront: 4.3, faces: "back" },
    path: [{ x: 0.4, beyondFront: 2.7, sway: 0 }, { x: 0.4, beyondFront: 1.5, sway: 0.35 }, { x: 20, beyondFront: 1.5, sway: 0 }, { x: 20, beyondFront: 2.7, sway: 0.4 }],
    dirt: Array.from({ length: 18 }, () => "grass"),
  },
];

// How long each kind takes to gather, piece by piece.
export const DIRT_KINDS = {
  dust: { gatherSeconds: 420, pieces: 9, size: [0.07, 0.03, 0.07], spread: 0.24, colors: ["#8d8474", "#a39a89", "#776f61"] },
  crumbs: { gatherSeconds: 90, pieces: 10, size: [0.05, 0.04, 0.05], spread: 0.22, colors: ["#b5793a", "#d39a55", "#8a5526"] },
  coffee: { gatherSeconds: 25, pieces: 5, size: [0.17, 0.008, 0.15], spread: 0.13, colors: ["#5b3a22", "#6d472b"] },
  paper: { gatherSeconds: 150, pieces: 3, size: [0.11, 0.09, 0.1], spread: 0.17, colors: ["#fbfbf6", "#e6ecf5"] },
  leaves: { gatherSeconds: 240, pieces: 6, size: [0.12, 0.015, 0.08], spread: 0.24, colors: ["#c98a3a", "#a9642a", "#7f9a3e"] },
  grass: { gatherSeconds: 900, pieces: 11, size: [0.04, 0.2, 0.04], spread: 0.26, colors: ["#8cc063", "#7ab552", "#a2cf74"] },
};

export const FOUNTAIN_FISH = [
  { radius: 0.72, wander: 0.1, everySeconds: 13, offset: 0, color: "#ff8a3a" },
  { radius: 0.66, wander: 0.14, everySeconds: 17, offset: 0.4, color: "#ffd166" },
  { radius: 0.76, wander: 0.08, everySeconds: 21, offset: 0.7, color: "#fff4ea" },
];

export const BUTTERFLIES = [
  { x: 2.5, beyondFront: 0.6, reachX: 1.8, reachZ: 0.28, height: 0.75, everySeconds: 19, offset: 0.1, color: "#ffd166" },
  { x: 7.4, beyondFront: 0.6, reachX: 1.7, reachZ: 0.3, height: 0.85, everySeconds: 23, offset: 0.45, color: "#ff8fb8" },
  { x: 12.4, beyondFront: 0.6, reachX: 1.9, reachZ: 0.26, height: 0.7, everySeconds: 17, offset: 0.8, color: "#8fc7ff" },
  { x: 17.2, beyondFront: 0.6, reachX: 1.6, reachZ: 0.3, height: 0.8, everySeconds: 26, offset: 0.25, color: "#ffffff" },
  { x: 29.4, beyondFront: 0.7, reachX: 2.4, reachZ: 0.32, height: 0.8, everySeconds: 21, offset: 0.6, color: "#c89bff" },
];
