import { closeSync, openSync, readSync } from "node:fs";

// Up to "bytes" from the start of a file, never the rest of it. Throws like any read when the file is not there.
export function readHead(file, bytes) {
  const handle = openSync(file, "r");
  try {
    const buffer = Buffer.alloc(bytes);
    const length = readSync(handle, buffer, 0, bytes, 0);
    return { text: buffer.toString("utf8", 0, length), isWhole: length < bytes };
  } finally {
    closeSync(handle);
  }
}
