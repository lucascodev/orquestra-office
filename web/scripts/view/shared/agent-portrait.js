import { looksOf } from "../../domain/office/agent-looks.js";

const EYES = "#1b1f2b";
// A 12 by 12 pixel head and shoulders, drawn as runs [x, y, width, height] so it stays crisp at any size.
const HAIR_TOP = [[3, 0, 6, 1], [2, 1, 8, 2]];
const HAIR_SHORT_SIDES = [[2, 3, 1, 2], [9, 3, 1, 2]];
const HAIR_LONG_SIDES = [[1, 3, 2, 6], [9, 3, 2, 6]];
const FACE = [[3, 3, 6, 5], [5, 8, 2, 1]];
const EYE_RUNS = [[4, 5, 1, 1], [7, 5, 1, 1]];
const SHIRT = [[2, 9, 8, 3]];

const rects = (runs, color) => runs.map(([x, y, width, height]) => `<rect x="${x}" y="${y}" width="${width}" height="${height}" fill="${color}"/>`).join("");

/** The face of the agent's character on the map, with the same skin, hair and shirt, to know who is who at a glance. */
export function renderAgentPortrait(agentKey) {
  const look = looksOf(agentKey);
  return `<svg class="agent-portrait" viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true">${
    rects(SHIRT, look.shirt)}${rects(FACE, look.skin)}${rects(HAIR_TOP, look.hair)}${rects(look.long ? HAIR_LONG_SIDES : HAIR_SHORT_SIDES, look.hair)}${rects(EYE_RUNS, EYES)}</svg>`;
}
