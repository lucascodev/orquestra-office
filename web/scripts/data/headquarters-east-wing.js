import { AREA_NAMES } from "./text/pt-br/places.js";

// The east wing: the server room behind the corridor, your room and the library in front of it. Coordinates as in
// headquarters-areas.js: a "z" is measured from the back wall, "fromFront" back from the facade.
export const EAST_WING_X = 26;
export const EAST_WING_WIDTH = 7;

const PARTITION_HEIGHT = 1;
const LOW_WALL_HEIGHT = 0.5;
const GLASS_TOP = 2;
const THIN = 0.12;
const EAST_WALL_X = 32.9;
const RECEPTION_SIDE_X = 25.9;

export const EAST_WING_AREAS = [
  { id: "servers", name: AREA_NAMES.servers, x: 26, z: 0, w: 7, d: 6 },
  { id: "director", name: AREA_NAMES.director, x: 26, z: 8, w: 7, d: 5 },
  // Not "Biblioteca": that is the name of an island theme, and a room list with both would read as the same place.
  { id: "library", name: AREA_NAMES.library, x: 26, z: 13, w: 7, untilFront: true },
];

const glassWall = (id, x, z, w, d, height = PARTITION_HEIGHT) => ({ id, kind: "facade", x, z, w, d, height, glassTop: GLASS_TOP });
const partition = (id, x, z, w, d) => ({ id, kind: "partition", x, z, w, d, height: PARTITION_HEIGHT });

export const EAST_WING_WALLS = [
  glassWall("lounge-servers", RECEPTION_SIDE_X, 0.2, THIN, 5.7),
  glassWall("servers-front-west", 26, 5.9, 2.9, THIN),
  glassWall("servers-front-east", 30.1, 5.9, 2.9, THIN),
  glassWall("east-wall-servers", EAST_WALL_X, 0.2, THIN, 5.7, LOW_WALL_HEIGHT),
  glassWall("east-wall-corridor", EAST_WALL_X, 6, THIN, 2, LOW_WALL_HEIGHT),
  glassWall("east-wall-director", EAST_WALL_X, 8, THIN, 5, LOW_WALL_HEIGHT),
  { id: "east-wall-library", kind: "facade", x: EAST_WALL_X, z: 13, w: THIN, untilFront: true, height: LOW_WALL_HEIGHT, glassTop: GLASS_TOP },
  glassWall("corridor-director-west", 26, 8, 2.9, THIN),
  glassWall("corridor-director-east", 30.1, 8, 2.8, THIN),
  partition("reception-director", RECEPTION_SIDE_X, 8.12, THIN, 5.28),
  { id: "reception-library", kind: "partition", x: RECEPTION_SIDE_X, z: 14.6, w: THIN, untilFront: true, height: PARTITION_HEIGHT },
  partition("director-library", 26.02, 13, 6.88, THIN),
  { id: "facade-east", kind: "facade", x: 26, fromFront: 0.1, w: 6.9, d: THIN, height: LOW_WALL_HEIGHT, glassTop: GLASS_TOP },
];

export const EAST_WING_DOORS = [
  { id: "servers-door", from: "corridor", to: "servers", x: 28.9, z: 5.9, w: 1.2, d: THIN },
  { id: "director-door", from: "corridor", to: "director", x: 28.9, z: 8, w: 1.2, d: THIN },
  { id: "library-door", from: "reception", to: "library", x: RECEPTION_SIDE_X, z: 13.4, w: THIN, d: 1.2 },
];

const RACK = { w: 0.8, d: 0.9, height: 2 };
const SIDE_RACK = { w: 0.9, d: 0.8, height: 2 };
const BACK_RACK_COUNT = 6;
const SIDE_RACK_COUNT = 3;
const SHELF_COUNT = 5;

const backRack = (index) => ({ id: `rack-back-${index}`, kind: "serverRack", areaId: "servers", x: 26.5 + index * RACK.w, z: 0.3, ...RACK, faces: "front" });
const sideRack = (index) => ({ id: `rack-side-${index}`, kind: "serverRack", areaId: "servers", x: 26.2, z: 2.2 + index * SIDE_RACK.d, ...SIDE_RACK, faces: "east" });
const shelf = (index) => ({ id: `library-shelf-${index}`, kind: "bookshelf", areaId: "library", x: 26.9 + index * 1.2, z: 13.15, w: 1.15, d: 0.4, height: 1.9 });
const seat = (id, areaId, x, z, faces) => ({ id, kind: "chair", areaId, x: x - 0.25, z: z - 0.25, w: 0.5, d: 0.5, height: 0.45, faces });

export const EAST_WING_FURNITURE = [
  ...Array.from({ length: BACK_RACK_COUNT }, (_, index) => backRack(index)),
  ...Array.from({ length: SIDE_RACK_COUNT }, (_, index) => sideRack(index)),
  { id: "cooling-unit", kind: "coolingUnit", areaId: "servers", x: 31.7, z: 0.3, w: 1, d: 0.8, height: 1.9 },
  { id: "console-desk", kind: "consoleDesk", areaId: "servers", x: 30.9, z: 2.5, w: 1.7, d: 0.7, height: 0.76 },
  seat("console-chair", "servers", 31.75, 3.5, "back"),
  { id: "power-cabinet", kind: "powerCabinet", areaId: "servers", x: 32, z: 4.7, w: 0.7, d: 0.8, height: 1.2 },
  { id: "executive-desk", kind: "executiveDesk", areaId: "director", x: 30.3, z: 9.5, w: 2.2, d: 0.9, height: 0.76 },
  { id: "executive-chair", kind: "executiveChair", areaId: "director", x: 31.1, z: 8.7, w: 0.6, d: 0.6, height: 0.5, faces: "front" },
  { id: "credenza", kind: "credenza", areaId: "director", x: 26.4, z: 8.25, w: 2.2, d: 0.45, height: 0.85 },
  { id: "director-couch", kind: "couch", areaId: "director", x: 26.25, z: 9.6, w: 0.9, d: 2.2, height: 0.5, faces: "east" },
  { id: "director-table", kind: "roundTable", areaId: "director", x: 27.6, z: 10.3, w: 0.8, d: 0.8, height: 0.42 },
  { id: "director-lamp", kind: "floorLamp", areaId: "director", x: 32.3, z: 8.3, w: 0.4, d: 0.4, height: 1.6 },
  { id: "director-plant", kind: "plant", areaId: "director", x: 32.1, z: 12.15, w: 0.7, d: 0.7, height: 1.3 },
  ...Array.from({ length: SHELF_COUNT }, (_, index) => shelf(index)),
  { id: "reading-table", kind: "readingTable", areaId: "library", x: 28.6, z: 15, w: 2.4, d: 1, height: 0.75 },
  seat("reading-chair-0", "library", 29.2, 14.65, "front"),
  seat("reading-chair-1", "library", 30.4, 14.65, "front"),
  seat("reading-chair-2", "library", 29.2, 16.35, "back"),
  seat("reading-chair-3", "library", 30.4, 16.35, "back"),
  { id: "armchair-west", kind: "armchair", areaId: "library", x: 26.5, z: 15.2, w: 0.8, d: 0.8, height: 0.45, faces: "east" },
  { id: "armchair-east", kind: "armchair", areaId: "library", x: 31.9, z: 15, w: 0.8, d: 0.8, height: 0.45, faces: "west" },
  { id: "book-cart", kind: "bookCart", areaId: "library", x: 29.3, z: 17.3, w: 1.2, d: 0.42, height: 0.85 },
  { id: "library-lamp", kind: "floorLamp", areaId: "library", x: 32.35, z: 16.1, w: 0.4, d: 0.4, height: 1.6 },
  { id: "library-plant-west", kind: "plant", areaId: "library", x: 26.4, fromFront: 1, w: 0.7, d: 0.7, height: 1.2 },
  { id: "library-plant-east", kind: "plant", areaId: "library", x: 32, fromFront: 1, w: 0.7, d: 0.7, height: 1.4 },
];

const SERVERS_LANE_Z = 2.4;
const DIRECTOR_LANE_X = 29.5;
const LIBRARY_LANE_Z = 14;
const LIBRARY_SOUTH_LANE_Z = 16.95;
const LIBRARY_WEST_LANE = { x: 27.9, z: LIBRARY_LANE_Z };
const aroundReadingTable = (x) => [{ x: LIBRARY_WEST_LANE.x, z: LIBRARY_SOUTH_LANE_Z }, { x, z: LIBRARY_SOUTH_LANE_Z }];

export const EAST_WING_FREE_TIME_SPOTS = [
  { areaId: "library", activityId: "library", x: 29.2, z: 14.65, faces: "front", posture: "chair", access: { x: 29.2, z: LIBRARY_LANE_Z } },
  { areaId: "library", activityId: "library", x: 30.4, z: 14.65, faces: "front", posture: "chair", access: { x: 30.4, z: LIBRARY_LANE_Z } },
  { areaId: "library", activityId: "library", x: 29.2, z: 16.35, faces: "back", posture: "chair", access: LIBRARY_WEST_LANE, approach: aroundReadingTable(29.2) },
  { areaId: "library", activityId: "library", x: 30.4, z: 16.35, faces: "back", posture: "chair", access: LIBRARY_WEST_LANE, approach: aroundReadingTable(30.4) },
  { areaId: "library", activityId: "library", x: 26.9, z: 15.6, faces: "east", posture: "sofa", access: LIBRARY_WEST_LANE, approach: [{ x: 27.9, z: 15.6 }] },
  { areaId: "library", activityId: "library", x: 32.3, z: 15.4, faces: "west", posture: "sofa", access: { x: 31.5, z: LIBRARY_LANE_Z }, approach: [{ x: 31.5, z: 15.4 }] },
  { areaId: "library", activityId: "shelf", x: 28.1, z: LIBRARY_LANE_Z, faces: "back" },
  { areaId: "library", activityId: "shelf", x: 32.2, z: LIBRARY_LANE_Z, faces: "back" },
];

// Where someone with something to do away from the desk goes: the line in front of your desk and the racks.
export const DUTY_SPOTS = [
  { areaId: "director", dutyId: "yourRoom", x: 31.4, z: 11, faces: "back", access: { x: DIRECTOR_LANE_X, z: 11 } },
  { areaId: "director", dutyId: "yourRoom", x: 30.5, z: 11, faces: "back", access: { x: DIRECTOR_LANE_X, z: 11 } },
  { areaId: "director", dutyId: "yourRoom", x: 32.3, z: 11, faces: "back", access: { x: DIRECTOR_LANE_X, z: 11 } },
  { areaId: "director", dutyId: "yourRoom", x: 31.4, z: 11.9, faces: "back", access: { x: DIRECTOR_LANE_X, z: 11.9 } },
  { areaId: "director", dutyId: "yourRoom", x: 30.5, z: 11.9, faces: "back", access: { x: DIRECTOR_LANE_X, z: 11.9 } },
  { areaId: "servers", dutyId: "racks", x: 28.9, z: 1.8, faces: "back", access: { x: 28.9, z: SERVERS_LANE_Z } },
  { areaId: "servers", dutyId: "racks", x: 30.1, z: 1.8, faces: "back", access: { x: 30.1, z: SERVERS_LANE_Z } },
  { areaId: "servers", dutyId: "racks", x: 27.7, z: 1.8, faces: "back", access: { x: 27.7, z: SERVERS_LANE_Z } },
];

export const EAST_WING_WALK_PATHS = [
  [{ x: 29.5, z: 7 }, { x: 29.5, z: SERVERS_LANE_Z }],
  [{ x: 27.7, z: SERVERS_LANE_Z }, { x: 30.1, z: SERVERS_LANE_Z }],
  [{ x: 29.5, z: 4.3 }, { x: 31.75, z: 4.3 }],
  [{ x: DIRECTOR_LANE_X, z: 7 }, { x: DIRECTOR_LANE_X, z: 11.9 }],
  [{ x: 25.4, z: LIBRARY_LANE_Z }, { x: 32.2, z: LIBRARY_LANE_Z }],
];
