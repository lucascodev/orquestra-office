import { existsSync } from "node:fs";
import { join } from "node:path";

const WINDOWS_ROOTS = ["PROGRAMFILES", "PROGRAMFILES(X86)", "LOCALAPPDATA"];
const WINDOWS_PATH = ["Google", "Chrome", "Application", "chrome.exe"];
const KNOWN_PATHS = {
  darwin: ["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"],
  linux: ["/usr/bin/google-chrome", "/usr/bin/google-chrome-stable", "/usr/bin/chromium", "/usr/bin/chromium-browser"],
};

function candidatePaths(platform, env) {
  if (platform !== "win32") return KNOWN_PATHS[platform] ?? [];
  return WINDOWS_ROOTS.filter((root) => env[root]).map((root) => join(env[root], ...WINDOWS_PATH));
}

/** Where Chrome is: CHROME_PATH when set, or the usual place on each system. Null when there is none. */
export function findChrome({ platform = process.platform, env = process.env, exists = existsSync } = {}) {
  if (env.CHROME_PATH) return env.CHROME_PATH;
  return candidatePaths(platform, env).find((path) => exists(path)) ?? null;
}
