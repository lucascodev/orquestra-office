import { open, readdir } from "node:fs/promises";
import { join } from "node:path";

const MEMORY_FOLDER = "memory";
const NOTE_FILE = /\.md$/i;
const TRANSCRIPT_FILE = /\.jsonl$/i;
const NOTES_PER_FOLDER = 300;
const NOTE_BYTES = 64 * 1024;
const TRANSCRIPTS_ASKED = 3;
const TRANSCRIPT_HEAD_BYTES = 64 * 1024;
const WORKING_FOLDER = /"cwd":("(?:[^"\\]|\\.)*")/g;
const QUIET_ERRORS = new Set(["ENOENT", "ENOTDIR", "EACCES", "EPERM"]);

async function quietly(read, fallback) {
  try {
    return await read();
  } catch (error) {
    if (!QUIET_ERRORS.has(error.code)) throw error;
    return fallback;
  }
}

const entriesOf = (dir) => quietly(() => readdir(dir, { withFileTypes: true }), []);
const filesNamed = (entries, pattern) => entries.filter((entry) => entry.isFile() && pattern.test(entry.name)).map(({ name }) => name).sort();

async function readUpTo(file, limit) {
  const buffer = Buffer.alloc(limit);
  const { bytesRead } = await file.read(buffer, 0, limit, 0);
  return buffer.toString("utf8", 0, bytesRead);
}

async function headOf(path) {
  const file = await open(path, "r");
  try {
    return await readUpTo(file, TRANSCRIPT_HEAD_BYTES);
  } finally {
    await file.close();
  }
}

/** The folders where Claude Code keeps what it remembers of each project. A file is read again only when it changed. */
export function createClaudeMemoryFolders({ rootDir }) {
  let kept = new Map();
  const workingFolders = new Map();

  async function noteFile(dir, name, seen) {
    const path = join(dir, name);
    const file = await open(path, "r");
    try {
      const { mtimeMs, size } = await file.stat();
      const before = kept.get(path);
      const isSame = before?.modifiedAt === mtimeMs && before.size === size;
      const note = isSame ? before : { name, size, modifiedAt: mtimeMs, text: await readUpTo(file, Math.min(size, NOTE_BYTES)) };
      seen.set(path, note);
      return note;
    } finally {
      await file.close();
    }
  }

  // The transcripts of a folder say which path it stands for; once they did, they are not asked again.
  async function workingFoldersOf(folder, entries) {
    if (workingFolders.has(folder)) return workingFolders.get(folder);
    const transcripts = filesNamed(entries, TRANSCRIPT_FILE).slice(0, TRANSCRIPTS_ASKED);
    const heads = await Promise.all(transcripts.map((name) => quietly(() => headOf(join(rootDir, folder, name)), "")));
    const found = [...new Set(heads.flatMap((head) => [...head.matchAll(WORKING_FOLDER)].map(([, path]) => JSON.parse(path))))];
    if (found.length > 0) workingFolders.set(folder, found);
    return found;
  }

  async function readFolder(folder, seen) {
    const dir = join(rootDir, folder, MEMORY_FOLDER);
    const names = filesNamed(await entriesOf(dir), NOTE_FILE).slice(0, NOTES_PER_FOLDER);
    if (names.length === 0) return null;
    const files = (await Promise.all(names.map((name) => quietly(() => noteFile(dir, name, seen), null)))).filter(Boolean);
    return { folder, workingFolders: await workingFoldersOf(folder, await entriesOf(join(rootDir, folder))), files };
  }

  return async function readFolders() {
    if (!rootDir) return [];
    const seen = new Map();
    const folders = (await entriesOf(rootDir)).filter((entry) => entry.isDirectory()).map(({ name }) => name).sort();
    const read = await Promise.all(folders.map((folder) => readFolder(folder, seen)));
    kept = seen;
    return read.filter(Boolean);
  };
}
