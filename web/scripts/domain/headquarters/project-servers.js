import { themeById } from "../../data/themes.js";
import { hostedProjects } from "./project-hosting.js";

const RACK_KIND = "serverRack";
export const RACK_UNITS = 9;

// One unit per doubling, so the first notes already show and the 300 a project can hold still fit.
export const memoryUnits = (noteCount) => (noteCount > 0 ? Math.min(RACK_UNITS, 1 + Math.floor(Math.log2(noteCount))) : 0);

// Includes projects with nobody in the building.
export function projectServers(layout, projects, noteCounts = {}) {
  const racks = layout.decor.filter((item) => item.kind === RACK_KIND);
  const hosted = hostedProjects(Object.values(projects), racks.length);
  return racks.map((rack, index) => {
    const project = hosted[index];
    if (!project) return { rack, projectKey: null };
    const noteCount = noteCounts[project.key] ?? 0;
    return { rack, projectKey: project.key, projectName: project.name, color: themeById(project.template).rug, noteCount, units: memoryUnits(noteCount) };
  });
}
