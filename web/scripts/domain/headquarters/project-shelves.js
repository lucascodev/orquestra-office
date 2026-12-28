import { themeById } from "../../data/themes.js";
import { hostedProjects } from "./project-hosting.js";

const SHELF_KIND = "bookshelf";

// A project without documentation takes no bookcase; the ones left over keep the reading room's own books.
export function projectShelves(layout, projects, docCounts = {}) {
  const cases = layout.decor.filter((item) => item.kind === SHELF_KIND);
  const documented = Object.values(projects).filter(({ key }) => docCounts[key] > 0);
  const hosted = hostedProjects(documented, cases.length);
  return cases.map((shelf, index) => {
    const project = hosted[index];
    if (!project) return { shelf, projectKey: null };
    return { shelf, projectKey: project.key, projectName: project.name, theme: themeById(project.template).id, docCount: docCounts[project.key] };
  });
}
