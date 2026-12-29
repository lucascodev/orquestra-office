// The light over the headquarters at some hours of the day; in between, each value goes evenly from one to the next.
// "sun" is the sun from SUNRISE to SUNSET and the moon after that, so its light is off at the moments one takes the place of the
// other. "lamps" is how lit the rooms, the lamp posts and the windows are.
export const SUNRISE = 5.6;
export const SUNSET = 18.7;

const NIGHT = { sky: "#5f74b8", ground: "#1d2547", skyIntensity: 1.05, sun: "#9db4ff", sunIntensity: 0.55, backdrop: "#080b18", lamps: 1 };
const DAY = { sky: "#fff8ec", ground: "#aeb9d6", skyIntensity: 2.25, sun: "#fff4e0", sunIntensity: 1.5, backdrop: "#27414f", lamps: 0 };

export const DAYLIGHT = [
  { hour: 0, ...NIGHT },
  { hour: 4.8, ...NIGHT },
  { hour: SUNRISE, sky: "#9a8fc4", ground: "#454a78", skyIntensity: 1.35, sun: "#ffb28a", sunIntensity: 0, backdrop: "#241f3c", lamps: 0.9 },
  { hour: 6.5, sky: "#ffdcc0", ground: "#858cb4", skyIntensity: 1.8, sun: "#ffb27a", sunIntensity: 1.1, backdrop: "#4a3a48", lamps: 0.3 },
  { hour: 8, ...DAY },
  { hour: 16, ...DAY },
  { hour: 17.6, sky: "#ffe0ba", ground: "#989ac0", skyIntensity: 1.95, sun: "#ffab5e", sunIntensity: 1.5, backdrop: "#4d3a3a", lamps: 0.2 },
  { hour: SUNSET, sky: "#a78cba", ground: "#4d4e7c", skyIntensity: 1.35, sun: "#ff9a6a", sunIntensity: 0, backdrop: "#271f3d", lamps: 0.95 },
  { hour: 19.6, ...NIGHT },
  { hour: 24, ...NIGHT },
];

// How far the sun goes to each side, how high it is at its lowest and how much it climbs, seen from the middle of the building.
// It always stays on the side of the camera, or every face turned to it would be in shade.
export const SUN_PATH = { side: 13, lowest: 6, climb: 15, front: 9 };
export const MOON_PLACE = { x: -7, y: 20, z: 9 };

// The lamps of each room, by the id of its area, and the light that lays the shadows in all of them once those are on.
export const ROOM_LIGHTS = {
  meeting: { color: "#fff0dc", intensity: 2.2 },
  pantry: { color: "#ffd9a0", intensity: 2.3 },
  games: { color: "#c3a6ff", intensity: 2.3 },
  lounge: { color: "#ffc98a", intensity: 2 },
  corridor: { color: "#ffe6c8", intensity: 1.8 },
  work: { color: "#ffebd2", intensity: 2.3 },
  reception: { color: "#ffdda8", intensity: 2.3 },
  servers: { color: "#86bdff", intensity: 2.2 },
  director: { color: "#ffcf94", intensity: 2.1 },
  library: { color: "#ffc27a", intensity: 2.2 },
};
export const CEILING_SHADOW_LIGHT = { color: "#ffe2bb", intensity: 1.15 };
export const LAMP_POST_LIGHT = { color: "#ffc877", intensity: 3.2 };
