import { closeSync, fstatSync, openSync, readSync } from "node:fs";
import { join } from "node:path";

// A long session's transcript runs to tens of megabytes; its recent end holds more than the history keeps.
const RECENT_BYTES = 8 * 1024 * 1024;
const QUIET_ERRORS = new Set(["ENOENT", "ENOTDIR", "EACCES", "EPERM"]);

/** The latest whole lines of a transcript, its relative path checked by the caller; none when it cannot be read. */
export function createTranscriptFile({ rootDir }) {
  return function recentLinesOf(path) {
    if (!rootDir || !path) return [];
    let fd = null;
    try {
      fd = openSync(join(rootDir, path), "r");
      const size = fstatSync(fd).size;
      const start = Math.max(size - RECENT_BYTES, 0);
      const buffer = Buffer.alloc(size - start);
      const read = readSync(fd, buffer, 0, buffer.length, start);
      const lines = buffer.subarray(0, read).toString("utf8").split("\n");
      // Reading from the middle of a file starts in the middle of a line, which is dropped.
      return start > 0 ? lines.slice(1) : lines;
    } catch (error) {
      if (!QUIET_ERRORS.has(error.code)) throw error;
      return [];
    } finally {
      if (fd !== null) closeSync(fd);
    }
  };
}
