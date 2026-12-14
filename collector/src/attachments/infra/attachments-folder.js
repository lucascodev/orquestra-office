import { randomUUID } from "node:crypto";
import { readdirSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const OWNER_ONLY_FILE = 0o600;
const ID_LENGTH = 8;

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

  return { save, removeOlderThan };
}
