import { execFileSync } from "node:child_process";
import { basename, dirname } from "node:path";

const GIT_TIMEOUT_MS = 1_500;
const WINDOWS = "win32";
const FIRST_SAFE_LIBUV = Object.freeze({ major: 1, minor: 48 });
const MAJOR_MINOR = /^(\d+)\.(\d+)(?:\.|$)/;
const UNEXPANDED = /^\$\{/;

// Windows searches the current folder for git.exe unless NoDefaultCurrentDirectoryInExePath is set, and libuv honors it only
// from 1.48 on. On an older libuv, looking git up inside an opened repository could run a planted git.exe, so it is skipped.
export function canLookUpGitSafely({ platform, libuvVersion }) {
  if (platform !== WINDOWS) return true;
  const match = MAJOR_MINOR.exec(libuvVersion ?? "");
  if (!match) return false;
  const [major, minor] = [Number(match[1]), Number(match[2])];
  return major > FIRST_SAFE_LIBUV.major || (major === FIRST_SAFE_LIBUV.major && minor >= FIRST_SAFE_LIBUV.minor);
}

/** The folder the session works in: the project folder Claude Code names, or where it started this server. */
export function workingFolderOf({ projectDir, cwd }) {
  return typeof projectDir === "string" && projectDir && !UNEXPANDED.test(projectDir) ? projectDir : cwd;
}

/**
 * The project the memory belongs to: the main folder of the repository, so every worktree shares one memory, as every
 * worktree shares one island. Outside a repository, the folder itself.
 */
export function projectRootOf(folder, { canUseGit = true, runGit = execFileSync } = {}) {
  if (!canUseGit) return folder;
  try {
    const commonDir = runGit("git", ["rev-parse", "--path-format=absolute", "--git-common-dir"], { cwd: folder, timeout: GIT_TIMEOUT_MS, stdio: ["ignore", "pipe", "ignore"], encoding: "utf8" }).trim();
    return basename(commonDir) === ".git" ? dirname(commonDir) : folder;
  } catch {
    return folder;
  }
}
