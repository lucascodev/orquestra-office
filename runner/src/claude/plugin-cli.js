import { execFile } from "node:child_process";

const LIST_TIMEOUT_MS = 60_000;
const CHANGE_TIMEOUT_MS = 180_000;
const OUTPUT_LIMIT = 64 * 1024 * 1024;
const USER_SCOPE = ["--scope", "user"];

function parsedJson(text) {
  try {
    return JSON.parse(text);
  } catch {
    // --json prints one object on its last line; anything before it is progress.
    const lastLine = String(text).trim().split("\n").at(-1) ?? "";
    return JSON.parse(lastLine);
  }
}

/**
 * Claude Code's own plugin commands, run without a shell and with arguments the caller already checked. Installing reaches
 * every session from the next one on, as installing in the terminal does.
 */
export function createPluginCli({ command = "claude", run = execFile } = {}) {
  const claude = (args, timeout) => new Promise((resolve, reject) => {
    run(command, args, { timeout, maxBuffer: OUTPUT_LIMIT, windowsHide: true, encoding: "utf8" }, (error, stdout, stderr) => {
      if (error) reject(new Error(String(stderr || error.message).trim().slice(0, 500)));
      else resolve(stdout);
    });
  });

  return {
    installed: async () => parsedJson(await claude(["plugin", "list", "--json"], LIST_TIMEOUT_MS)),
    catalog: async () => parsedJson(await claude(["plugin", "list", "--json", "--available"], LIST_TIMEOUT_MS)),
    install: (pluginId) => claude(["plugin", "install", pluginId, ...USER_SCOPE, "-y"], CHANGE_TIMEOUT_MS),
    setEnabled: (pluginId, isEnabled) => claude(["plugin", isEnabled ? "enable" : "disable", pluginId, ...USER_SCOPE], CHANGE_TIMEOUT_MS),
    addMarketplace: (source) => claude(["plugin", "marketplace", "add", source, ...USER_SCOPE], CHANGE_TIMEOUT_MS),
  };
}
