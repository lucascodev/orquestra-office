import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const NOT_ALLOWED = "EPERM";

function isRunning(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return error.code === NOT_ALLOWED;
  }
}

function openSessionIn(path) {
  try {
    const { pid, sessionId } = JSON.parse(readFileSync(path, "utf8"));
    return typeof sessionId === "string" && isRunning(pid) ? [sessionId] : [];
  } catch {
    return [];
  }
}

// Claude Code keeps one file per running process. One that crashed leaves its file behind, so the process is checked too.
export function createOpenSessionIds(claudeDir) {
  const directory = join(claudeDir, "sessions");
  return function readOpenSessionIds() {
    try {
      return new Set(readdirSync(directory).filter((name) => name.endsWith(".json")).flatMap((name) => openSessionIn(join(directory, name))));
    } catch {
      return null;
    }
  };
}
