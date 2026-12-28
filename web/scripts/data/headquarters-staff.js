import { STAFF_TAGS } from "./text/pt-br/places.js";

// The people who work for the building itself. Each one goes round its posts in order, staying "seconds" on each; someone
// with a single post never leaves it. When they work and rest is in headquarters-routines.js. Coordinates as in headquarters-areas.js.
const LIBRARY_AISLE = { x: 27.9, z: 14 };
const BEHIND_READING_TABLE_Z = 16.95;

export const STAFF = [
  {
    id: "receptionist",
    tag: STAFF_TAGS.receptionist,
    posts: [{ x: 22.8, z: 11.1, faces: "front", reaction: "typing" }],
  },
  {
    id: "you",
    tag: STAFF_TAGS.you,
    posts: [{ x: 31.4, z: 9, faces: "front", posture: "chair", reaction: "reading" }],
  },
  {
    id: "technician",
    tag: STAFF_TAGS.technician,
    posts: [
      { x: 31.75, z: 3.5, faces: "back", posture: "chair", reaction: "running", seconds: 50, access: { x: 31.75, z: 4.3 } },
      { x: 27.6, z: 3.4, faces: "west", reaction: "maintaining", seconds: 18, access: { x: 27.7, z: 2.4 } },
      { x: 32.2, z: 1.65, faces: "back", reaction: "maintaining", seconds: 14, access: { x: 30.1, z: 2.4 }, approach: [{ x: 30.1, z: 1.8 }, { x: 32.2, z: 1.8 }] },
    ],
  },
  {
    id: "caretaker",
    tag: STAFF_TAGS.caretaker,
    posts: [
      { x: 27.5, fromFront: 0.7, faces: "west", reaction: "watering", seconds: 22, access: LIBRARY_AISLE, approach: [{ x: 27.9, z: BEHIND_READING_TABLE_Z }] },
      { x: 31.6, fromFront: 0.65, faces: "east", reaction: "watering", seconds: 22, access: LIBRARY_AISLE, approach: [{ x: 27.9, z: BEHIND_READING_TABLE_Z }, { x: 31.6, z: BEHIND_READING_TABLE_Z }] },
      { x: 28.2, z: BEHIND_READING_TABLE_Z, faces: "west", reaction: "sweeping", seconds: 32, access: LIBRARY_AISLE, approach: [{ x: 27.9, z: BEHIND_READING_TABLE_Z }] },
      { x: 32.36, z: 7, faces: "east", reaction: "wipingGlass", seconds: 34 },
      { x: 23.4, z: 14, faces: "west", reaction: "sweeping", seconds: 40 },
    ],
  },
  {
    id: "guard",
    tag: STAFF_TAGS.guard,
    posts: [
      { x: 24, z: 14, faces: "front", reaction: "gazing", seconds: 30 },
      { x: 22.7, beyondFront: 5.7, faces: "front", reaction: "gazing", seconds: 45 },
      { x: 30.8, z: 7, faces: "back", reaction: "gazing", seconds: 50 },
      { x: 13.2, z: 7, faces: "front", reaction: "gazing", seconds: 40 },
      { x: 2.8, z: 7, faces: "front", reaction: "gazing", seconds: 40 },
    ],
  },
];
