// The gardener's round: one post beside each tree whose foot is in view, in walking order, on the side the camera sees. Coordinates as in headquarters-yard.js.
// "detour" is how much longer than straight the walk to that post is, in floor units.
export const RAKE_SECONDS = 15;
const SHORT_DETOUR = 4.5;
const WAY_BACK_DETOUR = 16;

const WEST_LANE_X = -0.2;
const SOUTH_LANE = 8.4;
const BENCH_LANE = 5.7;
const FOUNTAIN_LANE = 6.1;
const EAST_LANE_X = 33.4;
const NEXT_TO_OAK_X = 12;
const MAIN_PATH_X = 22.7;

const rakingAt = (treeId, place) => ({ treeId, reaction: "raking", workSeconds: RAKE_SECONDS, detour: SHORT_DETOUR, ...place });

export const GARDEN_POSTS = [
  rakingAt("west-ipe", { x: WEST_LANE_X, beyondFront: 1.2, faces: "west", detour: WAY_BACK_DETOUR }),
  rakingAt("west-oak", { x: WEST_LANE_X, beyondFront: 6.3, faces: "west" }),
  rakingAt("sign-oak", { x: NEXT_TO_OAK_X, beyondFront: 7.7, faces: "west" }),
  rakingAt("path-ipe", { x: 21, beyondFront: 7.8, faces: "west", detour: 7, access: { x: MAIN_PATH_X, beyondFront: FOUNTAIN_LANE }, approach: [{ x: MAIN_PATH_X, beyondFront: 7.8 }] }),
  rakingAt("fountain-oak", { x: 29.4, beyondFront: 7.6, faces: "west", access: { x: 29.4, beyondFront: FOUNTAIN_LANE } }),
  rakingAt("bikes-ipe", { x: 28.5, beyondFront: 2.6, faces: "back", access: { x: 28.5, beyondFront: FOUNTAIN_LANE } }),
  rakingAt("corner-pine", { x: 34, beyondFront: 7.4, faces: "back", access: { x: EAST_LANE_X, beyondFront: 7.4 } }),
  rakingAt("corner-birch", { x: 34, beyondFront: 1.7, faces: "back", access: { x: EAST_LANE_X, beyondFront: 1.7 } }),
  rakingAt("east-oak", { x: 34.1, z: 15.2, faces: "back", access: { x: EAST_LANE_X, z: 15.2 } }),
  rakingAt("east-ipe", { x: 34.1, z: 10.2, faces: "back", access: { x: EAST_LANE_X, z: 10.2 } }),
  rakingAt("east-birch", { x: 34.1, z: 4.2, faces: "back", access: { x: EAST_LANE_X, z: 4.2 } }),
];

export const GARDENER = { id: "gardener", tag: "jardinagem", posts: GARDEN_POSTS };

export const GARDEN_WALK_PATHS = [
  [
    { x: WEST_LANE_X, beyondFront: 1.2 }, { x: WEST_LANE_X, beyondFront: SOUTH_LANE }, { x: NEXT_TO_OAK_X, beyondFront: SOUTH_LANE },
    { x: NEXT_TO_OAK_X, beyondFront: BENCH_LANE }, { x: 14.7, beyondFront: BENCH_LANE },
  ],
  [{ x: MAIN_PATH_X, beyondFront: BENCH_LANE }, { x: MAIN_PATH_X, beyondFront: FOUNTAIN_LANE }, { x: EAST_LANE_X, beyondFront: FOUNTAIN_LANE }],
  [{ x: EAST_LANE_X, beyondFront: 7.4 }, { x: EAST_LANE_X, z: 3.4 }],
];
