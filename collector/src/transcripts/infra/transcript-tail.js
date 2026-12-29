import { closeSync, fstatSync, openSync, readSync } from "node:fs";
import { join } from "node:path";

// A new file is read from its last part only: what came before the collector saw it is the past, not news.
const FIRST_READ_BYTES = 64 * 1024;
// A message with pasted images is one line of several megabytes; a smaller window would cut it and lose it.
const READ_LIMIT_BYTES = 24 * 1024 * 1024;
const FILE_LIMIT = 300;
const NEWLINE = 0x0a;
const QUIET_ERRORS = new Set(["ENOENT", "ENOTDIR", "EACCES", "EPERM"]);
// A subagent's transcript is created after its first event, so a missing file is expected and not worth a warning.
const NOT_YET_WRITTEN = "ENOENT";

/**
 * Reads the lines added to a transcript since the last read. Only whole lines count: one still being written waits for the
 * next read. Paths are relative to the root and were checked by the caller; a file that cannot be read gives no lines.
 */
export function createTranscriptTail({ rootDir }) {
  const offsets = new Map();
  const warned = new Set();

  function remember(path, offset) {
    offsets.delete(path);
    offsets.set(path, offset);
    if (offsets.size > FILE_LIMIT) offsets.delete(offsets.keys().next().value);
  }

  function warnOnce(path, error) {
    if (warned.has(path)) return;
    warned.add(path);
    console.warn(`transcript ${path} could not be read: ${error.code ?? error.message}`);
  }

  function readFrom(fd, start, end) {
    const buffer = Buffer.alloc(end - start);
    const read = readSync(fd, buffer, 0, buffer.length, start);
    return buffer.subarray(0, read);
  }

  function newLinesOf(path) {
    if (!rootDir || !path) return [];
    let fd = null;
    try {
      fd = openSync(join(rootDir, path), "r");
      const size = fstatSync(fd).size;
      const known = offsets.get(path);
      const isFirstRead = known === undefined || known > size;
      const start = Math.max(isFirstRead ? size - FIRST_READ_BYTES : known, size - READ_LIMIT_BYTES, 0);
      const bytes = readFrom(fd, start, size);
      const lastNewline = bytes.lastIndexOf(NEWLINE);
      // No whole line yet: a first read from inside the file tries again next time, so it never starts inside a line it took
      // for whole. One from the very start keeps that start, or a burst past the first-read window would lose its first lines.
      if (lastNewline === -1) {
        if (start === 0) remember(path, 0);
        return [];
      }
      remember(path, start + lastNewline + 1);
      const lines = bytes.subarray(0, lastNewline).toString("utf8").split("\n");
      // Reading from the middle of a file starts in the middle of a line, which is dropped.
      return start > 0 && start !== known ? lines.slice(1) : lines;
    } catch (error) {
      if (!QUIET_ERRORS.has(error.code)) throw error;
      if (error.code !== NOT_YET_WRITTEN) warnOnce(path, error);
      return [];
    } finally {
      if (fd !== null) closeSync(fd);
    }
  }

  return { newLinesOf };
}
