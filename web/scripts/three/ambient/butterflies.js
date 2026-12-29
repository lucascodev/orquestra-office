import { butterflyAt } from "../../domain/ambient/flutter.js";
import { box, group, shade } from "../kit.js";

const BODY = "#3a2f2a";
const HIDDEN = 1e-4;

function buildButterfly(parent, flight) {
  const insect = group(parent);
  box(insect, [0.02, 0.02, 0.12], [-0.01, 0, -0.06], BODY, { shadow: false });
  const wings = [-1, 1].map((side) => {
    const wing = group(insect);
    const left = side < 0 ? -0.11 : 0;
    box(wing, [0.11, 0.008, 0.08], [left, 0.01, -0.01], flight.color, { shadow: false });
    box(wing, [0.08, 0.008, 0.06], [side < 0 ? -0.08 : 0, 0.01, -0.07], shade(flight.color, -0.15), { shadow: false });
    return { wing, side };
  });
  return (seconds, isAsleep) => {
    insect.scale.setScalar(isAsleep ? HIDDEN : 1);
    const { x, y, z, heading, wing: open } = butterflyAt(flight, seconds);
    insect.position.set(x, y, z);
    insect.rotation.y = heading;
    wings.forEach(({ wing, side }) => { wing.rotation.z = side * open; });
  };
}

export function buildButterflies(parent, { butterflies }) {
  const steps = butterflies.map((flight) => buildButterfly(parent, flight));
  return (seconds, { isDark }) => steps.forEach((step) => step(seconds, isDark));
}
