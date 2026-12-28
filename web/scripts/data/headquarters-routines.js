// The day of whoever works for the building, in hours of the viewer's clock. Each round goes once by all the posts, and in
// between the person rests; nobody listed without "rounds" ever leaves the post during the hours. Places as in headquarters-areas.js.
const PANTRY_COUNTER_AISLE = { x: 10.7, z: 5.2 };
const FOUNTAIN_LANE = 6.1;
const BY_THE_COUNTER_Z = 2.3;

const pantryTable = (x, z, faces, approach = null) => ({
  x, z, faces, reaction: "snacking",
  ...(approach ? { access: PANTRY_COUNTER_AISLE, approach } : { access: { x, z: PANTRY_COUNTER_AISLE.z } }),
});
const fountainBench = (x, reaction) => ({ x, beyondFront: 6.65, faces: "back", posture: "chair", reaction, access: { x, beyondFront: FOUNTAIN_LANE } });

export const STAFF_ROUTINES = {
  receptionist: {
    hours: [[8, 12], [13, 18]], lunch: [12, 13],
    lunchSpot: pantryTable(9.5, 4.35, "back"),
  },
  technician: {
    hours: [[9, 13], [14, 19]], lunch: [13, 14], rounds: { everyMinutes: 12 },
    lunchSpot: pantryTable(11.9, 3.05, "front", [{ x: 10.7, z: BY_THE_COUNTER_Z }, { x: 11.9, z: BY_THE_COUNTER_Z }]),
    restSpot: { x: 31.75, z: 3.5, faces: "back", posture: "chair", reaction: "browsing", access: { x: 31.75, z: 4.3 } },
  },
  caretaker: {
    hours: [[7, 12], [13, 17]], lunch: [12, 13], rounds: { everyMinutes: 15, offsetMinutes: 5 },
    lunchSpot: fountainBench(26.65, "snacking"),
    restSpot: { ...pantryTable(9.5, 2.65, "front", [{ x: 10.7, z: BY_THE_COUNTER_Z }, { x: 9.5, z: BY_THE_COUNTER_Z }]), reaction: "coffee" },
  },
  librarian: {
    hours: [[9, 13], [14, 18]], lunch: [13, 14], rounds: { everyMinutes: 10, offsetMinutes: 3 },
    lunchSpot: pantryTable(9.5, 4.35, "back"),
    restSpot: { x: 29.9, z: 16.95, faces: "front", reaction: "browsingShelf", access: { x: 27.9, z: 14 }, approach: [{ x: 27.9, z: 16.95 }] },
  },
  gardener: {
    hours: [[7, 11.5], [12.5, 17]], lunch: [11.5, 12.5], rounds: { everyMinutes: 20 },
    lunchSpot: fountainBench(25.95, "snacking"),
    restSpot: fountainBench(25.95, "freshAir"),
  },
  guard: {
    hours: [[0, 7], [18, 24]], rounds: { everyMinutes: 15 },
    restSpot: { x: 22.8, z: 11.1, faces: "front", reaction: "gazing" },
  },
};
