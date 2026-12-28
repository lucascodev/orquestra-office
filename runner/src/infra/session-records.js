import { closeSync, fstatSync, openSync, readdirSync, readSync, statSync } from "node:fs";
import { join } from "node:path";
import { pathsOfFolder } from "./folder-path.js";

const RECORD_EXTENSION = ".jsonl";
// Records reach hundreds of megabytes, and what the list shows is in the first and last lines.
const PIECE_BYTES = 64 * 1024;
const NOT_IN_A_FOLDER_NAME = /[^a-zA-Z0-9]/g;
// Claude Code cuts the folder name of a very long path here and adds a hash of its own.
const FOLDER_NAME_LIMIT = 200;

const folderNameOf = (path) => path.replace(NOT_IN_A_FOLDER_NAME, "-").toLowerCase();

function holdsRecordsOf(directory, folderName) {
  const name = directory.toLowerCase();
  return folderName.length <= FOLDER_NAME_LIMIT ? name === folderName : name.startsWith(folderName.slice(0, FOLDER_NAME_LIMIT));
}

function entriesIn(directory) {
  try {
    return readdirSync(directory, { withFileTypes: true });
  } catch {
    return [];
  }
}

function recordAt(directory, name) {
  const path = join(directory, name);
  try {
    return [{ id: name.slice(0, -RECORD_EXTENSION.length), path, lastActiveAt: Math.round(statSync(path).mtimeMs) }];
  } catch {
    return [];
  }
}

function readPiece(file, position) {
  const buffer = Buffer.alloc(PIECE_BYTES);
  return buffer.toString("utf8", 0, readSync(file, buffer, 0, PIECE_BYTES, position));
}

/** Claude Code's own records on disk, one directory per project folder and one file per session. */
export function createSessionRecords(claudeDir) {
  const projectsDir = join(claudeDir, "projects");

  return {
    findRecords(folder) {
      const folderNames = pathsOfFolder(folder).map(folderNameOf);
      return entriesIn(projectsDir)
        .filter((entry) => entry.isDirectory() && folderNames.some((name) => holdsRecordsOf(entry.name, name)))
        .flatMap(({ name }) => {
          const directory = join(projectsDir, name);
          return entriesIn(directory).filter((entry) => entry.isFile() && entry.name.endsWith(RECORD_EXTENSION)).flatMap((entry) => recordAt(directory, entry.name));
        });
    },
    readRecord({ path }) {
      let file = null;
      try {
        file = openSync(path, "r");
        return { head: readPiece(file, 0), tail: readPiece(file, Math.max(0, fstatSync(file).size - PIECE_BYTES)) };
      } catch {
        return null;
      } finally {
        if (file !== null) closeSync(file);
      }
    },
  };
}
