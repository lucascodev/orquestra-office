import { readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { installedPlugins } from "./installed-plugins.mjs";
import { headingOf } from "./item-heading.mjs";
import { PLUGIN_PLACES, SKILL_FILE, TOOLBOX_KIND, TOOLBOX_ORIGIN, TOOLBOX_PLACES } from "./toolbox-places.mjs";

const ITEM_LIMIT = 400;
const AGENT_FOLDER_DEPTH = 2;
const IS_WINDOWS = process.platform === "win32";

function entriesOf(dir) {
  try {
    return readdirSync(dir, { withFileTypes: true });
  } catch {
    // A place that does not exist holds nothing.
    return [];
  }
}

function agentFiles(dir, extension, depth = AGENT_FOLDER_DEPTH) {
  return entriesOf(dir).flatMap((entry) => {
    if (entry.isDirectory()) return depth > 1 ? agentFiles(join(dir, entry.name), extension, depth - 1) : [];
    return entry.name.toLowerCase().endsWith(extension) ? [{ file: join(dir, entry.name), fallbackName: entry.name.slice(0, -extension.length) }] : [];
  });
}

// A skill folder may be a link to where the skill really lives, so anything that is not a plain file is tried.
const skillFiles = (dir) => entriesOf(dir).filter((entry) => !entry.isFile()).map((entry) => ({ file: join(dir, entry.name, SKILL_FILE), fallbackName: entry.name }));

function itemsIn(root, places, origin, fromOf) {
  return places.flatMap((place) => {
    const dir = join(root, place.folder);
    const files = place.kind === TOOLBOX_KIND.SKILL ? skillFiles(dir) : agentFiles(dir, place.extension);
    return files.flatMap(({ file, fallbackName }) => {
      const heading = headingOf(file);
      return heading ? [{ kind: place.kind, name: heading.name || fallbackName, description: heading.description, origin, from: fromOf(place) }] : [];
    });
  });
}

const folderOf = (place) => place.folder;
const pathKey = (path) => (IS_WINDOWS ? resolve(path).toLowerCase() : resolve(path));

// A session opened in the home folder itself has no project items, or each would be listed twice.
export function readToolbox({ projectRoot, homeDir }) {
  const isHome = pathKey(projectRoot) === pathKey(homeDir);
  const project = isHome ? [] : itemsIn(projectRoot, TOOLBOX_PLACES, TOOLBOX_ORIGIN.PROJECT, folderOf);
  const user = itemsIn(homeDir, TOOLBOX_PLACES, TOOLBOX_ORIGIN.USER, folderOf);
  const plugins = installedPlugins(join(homeDir, ".claude")).flatMap(({ name, dir }) => itemsIn(dir, PLUGIN_PLACES, TOOLBOX_ORIGIN.PLUGIN, () => name));
  return { project: project.slice(0, ITEM_LIMIT), shared: [...user, ...plugins].slice(0, ITEM_LIMIT) };
}
