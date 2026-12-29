import { randomUUID } from "node:crypto";
import { readdirSync, readFileSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const OWNER_ONLY_FILE = 0o600;
const ID_LENGTH = 8;
// Only a name this folder gave out is ever read back: the random prefix and a safe name, never a path.
const SAVED_NAME = /^[0-9a-f]{8}-[\w.-]{1,80}$/;
const MISSING = new Set(["ENOENT", "EISDIR"]);

// The folder on your machine where attachments wait for the agent; each file gets a random prefix so none overwrites another.
export function createAttachmentsFolder({ dir }) {
  function save(safeName, base64) {
    const fileName = `${randomUUID().slice(0, ID_LENGTH)}-${safeName}`;
    writeFileSync(join(dir, fileName), Buffer.from(base64, "base64"), { flag: "wx", mode: OWNER_ONLY_FILE });
    return fileName;
  }

  function removeOlderThan(cutoff) {
    for (const fileName of readdirSync(dir)) {
      const path = join(dir, fileName);
      const stats = statSync(path);
      if (stats.isFile() && stats.mtimeMs < cutoff) unlinkSync(path);
    }
  }

  function read(fileName) {
    if (typeof fileName !== "string" || !SAVED_NAME.test(fileName)) return null;
    try {
      return readFileSync(join(dir, fileName));
    } catch (error) {
      if (MISSING.has(error.code)) return null;
      throw error;
    }
  }

  return { save, read, removeOlderThan };
}
