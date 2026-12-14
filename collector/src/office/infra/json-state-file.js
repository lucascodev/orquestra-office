import { mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const SAVE_DELAY_MS = 2_000;
const MISSING_FILE = "ENOENT";
const OWNER_ONLY_FILE = 0o600;
const OWNER_ONLY_FOLDER = 0o700;
const AS_IS = (value) => value;

/**
 * A JSON file in the data folder, readable only by its owner, written whole through a temp file so a crash never leaves
 * half of it. Saves wait a moment after the last change, so a burst of changes writes once, and what is kept is worked out
 * then, not at every change.
 */
export function createJsonStateFile({ dataDir, fileName, what, savedOf = AS_IS }) {
  const file = join(dataDir, fileName);
  let timer = null;

  function saveNow(value) {
    clearTimeout(timer);
    timer = null;
    try {
      mkdirSync(dataDir, { recursive: true, mode: OWNER_ONLY_FOLDER });
      const temp = `${file}.tmp`;
      // A temp file left by a crash keeps its old mode through writeFileSync, so it goes first.
      rmSync(temp, { force: true });
      writeFileSync(temp, JSON.stringify(savedOf(value)), { mode: OWNER_ONLY_FILE });
      renameSync(temp, file);
    } catch (error) {
      console.error(`could not save ${what}: ${error.code ?? error.message}`);
    }
  }

  return {
    load() {
      try {
        return JSON.parse(readFileSync(file, "utf8"));
      } catch (error) {
        if (error.code !== MISSING_FILE) console.error(`could not read ${what}, starting empty: ${error.code ?? error.message}`);
        return null;
      }
    },
    scheduleSave(value) {
      clearTimeout(timer);
      timer = setTimeout(() => saveNow(value), SAVE_DELAY_MS);
    },
    saveNow,
  };
}
