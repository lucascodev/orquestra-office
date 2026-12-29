import { DAYLIGHT, MOON_PLACE, SUN_PATH, SUNRISE, SUNSET } from "../../data/headquarters-daylight.js";

const COLORS = ["sky", "ground", "sun", "backdrop"];
const AMOUNTS = ["skyIntensity", "sunIntensity", "lamps"];
const DARK_LAMPS = 0.5;

const mix = (from, to, share) => from + (to - from) * share;
const channelsOf = (hex) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));
const hexOf = (channels) => `#${channels.map((channel) => Math.round(channel).toString(16).padStart(2, "0")).join("")}`;

function mixedColor(from, to, share) {
  const target = channelsOf(to);
  return hexOf(channelsOf(from).map((channel, index) => mix(channel, target[index], share)));
}

function sunPlaceAt(hour) {
  if (hour < SUNRISE || hour >= SUNSET) return { ...MOON_PLACE };
  const angle = ((hour - SUNRISE) / (SUNSET - SUNRISE)) * Math.PI;
  return { x: Math.cos(angle) * SUN_PATH.side, y: SUN_PATH.lowest + Math.sin(angle) * SUN_PATH.climb, z: SUN_PATH.front };
}

/** The light at an hour from 0 to 24: where the sun or the moon is, the colors and how lit the lamps are. */
export function daylightAt(hour) {
  const next = Math.max(1, DAYLIGHT.findIndex((moment) => moment.hour > hour));
  const [from, to] = [DAYLIGHT[next - 1], DAYLIGHT[next]];
  const share = (hour - from.hour) / (to.hour - from.hour);
  const lamps = mix(from.lamps, to.lamps, share);
  return {
    ...Object.fromEntries(COLORS.map((name) => [name, mixedColor(from[name], to[name], share)])),
    ...Object.fromEntries(AMOUNTS.map((name) => [name, mix(from[name], to[name], share)])),
    sunPlace: sunPlaceAt(hour),
    isDark: lamps > DARK_LAMPS,
  };
}
