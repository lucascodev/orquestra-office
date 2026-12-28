import { readFileSync } from "node:fs";
import { join } from "node:path";
import { isPlainObject } from "./plain-object.mjs";

function readJson(file) {
  try {
    return JSON.parse(readFileSync(file, "utf8"));
  } catch {
    // No such file, or one being rewritten right now: there is nothing to list from it.
    return null;
  }
}

export function installedPlugins(claudeDir) {
  const installed = readJson(join(claudeDir, "plugins", "installed_plugins.json"))?.plugins;
  if (!isPlainObject(installed)) return [];
  const settings = readJson(join(claudeDir, "settings.json"));
  const enabled = isPlainObject(settings?.enabledPlugins) ? settings.enabledPlugins : {};
  return Object.entries(installed).filter(([id]) => enabled[id] !== false).flatMap(([id, installs]) => {
    const dir = Array.isArray(installs) ? installs.find((install) => typeof install?.installPath === "string")?.installPath : null;
    return dir ? [{ name: id.split("@")[0], dir }] : [];
  });
}
