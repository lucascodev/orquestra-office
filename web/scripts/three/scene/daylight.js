import { CEILING_SHADOW_LIGHT, LAMP_POST_LIGHT, ROOM_LIGHTS } from "../../data/headquarters-daylight.js";
import { daylightAt } from "../../domain/ambient/daylight.js";
import { THREE } from "../kit.js";
import { setLamps } from "../room-light.js";

const BACKDROP = "--hq-backdrop";
const FAINTEST = 0.01;
// The light moves so slowly that nobody sees it change more often than this.
const HOUR_STEP = 1 / 120;

const linearOf = ({ color, intensity }) => new THREE.Color(color).toArray().map((channel) => channel * intensity);
const ROOMS = Object.values(ROOM_LIGHTS).map(linearOf);
const POSTS = linearOf(LAMP_POST_LIGHT);
const CEILING = linearOf(CEILING_SHADOW_LIGHT);
const dimmed = (light, share) => light.map((channel) => channel * share);

/** Lights the headquarters as it is at that hour outside the window of whoever is looking. */
export function createDaylight({ scene, sun, moveSun, stage }) {
  const sky = new THREE.HemisphereLight();
  scene.add(sky);
  let shownHour = null;

  function lightLamps({ lamps, sun: color, sunIntensity }) {
    const outside = linearOf({ color, intensity: sunIntensity });
    setLamps({
      share: lamps, rooms: ROOMS.map((room) => dimmed(room, lamps)), posts: dimmed(POSTS, lamps),
      sunIndoors: CEILING.map((channel, index) => channel / Math.max(FAINTEST, outside[index])),
    });
  }

  /** Returns whether the light changed since the last time. */
  return function show(hour) {
    const step = Math.floor(hour / HOUR_STEP) * HOUR_STEP;
    if (step === shownHour) return false;
    shownHour = step;
    const light = daylightAt(step);
    sky.color.set(light.sky);
    sky.groundColor.set(light.ground);
    sky.intensity = light.skyIntensity;
    sun.color.set(light.sun);
    sun.intensity = light.sunIntensity;
    moveSun(light.sunPlace);
    lightLamps(light);
    stage.style.setProperty(BACKDROP, light.backdrop);
    return true;
  };
}
