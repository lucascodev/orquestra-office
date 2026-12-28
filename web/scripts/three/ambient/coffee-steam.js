import { cycleShare } from "../../domain/ambient/cycle.js";
import { clump } from "../kit.js";

const PUFFS = 5;
const RISE_SECONDS = 2.4;
const RISE = 0.5;
const PUFF = 0.09;
const COLOR = "#f7f4ee";

export function buildCoffeeSteam(parent, { steamSources }) {
  const puffs = steamSources.flatMap((source) => Array.from({ length: PUFFS }, (_, index) => ({
    source, offset: index / PUFFS, mesh: clump(parent, PUFF, [source.x, source.y, source.z], COLOR, { glow: true }),
  })));
  return (seconds) => puffs.forEach(({ source, offset, mesh }) => {
    const share = cycleShare(seconds, RISE_SECONDS, offset);
    mesh.position.set(source.x + Math.sin((share + offset) * Math.PI * 2) * 0.04, source.y + share * RISE, source.z);
    mesh.scale.setScalar(PUFF * Math.sin(share * Math.PI) + 1e-4);
  });
}
