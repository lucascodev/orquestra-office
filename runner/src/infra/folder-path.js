import { realpathSync } from "node:fs";
import { resolve } from "node:path";

const isCaseInsensitive = process.platform === "win32";

const comparable = (path) => (isCaseInsensitive ? path.toLowerCase() : path);

// Claude Code may have been started through a link to the folder, so both the path as written and the real one count.
export function pathsOfFolder(folder) {
  const written = resolve(folder);
  try {
    return [...new Set([written, realpathSync.native(written)])];
  } catch {
    return [written];
  }
}

export function isSameFolder(one, other) {
  const paths = new Set(pathsOfFolder(one).map(comparable));
  return pathsOfFolder(other).some((path) => paths.has(comparable(path)));
}
