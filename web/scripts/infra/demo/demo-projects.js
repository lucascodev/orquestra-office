import { DEMO_PROJECTS } from "./text/projects.js";

const folderOf = (name) => `${DEMO_PROJECTS.root}/${name}`;

// The folders of the example office, which are also the keys of its projects.
export const ORQUESTRA = folderOf(DEMO_PROJECTS.orquestra);
export const STORE = folderOf(DEMO_PROJECTS.store);
export const PLATFORMER = folderOf(DEMO_PROJECTS.platformer);
export const COMPANY_SITE = folderOf(DEMO_PROJECTS.site);
export const SHOWCASE = folderOf(DEMO_PROJECTS.showcaseFolder);

export const PROJECT_NAMES = {
  [ORQUESTRA]: DEMO_PROJECTS.orquestra,
  [STORE]: DEMO_PROJECTS.store,
  [PLATFORMER]: DEMO_PROJECTS.platformer,
  [COMPANY_SITE]: DEMO_PROJECTS.site,
  [SHOWCASE]: DEMO_PROJECTS.showcase,
};
