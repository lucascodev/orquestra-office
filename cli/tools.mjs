import { existsSync } from "node:fs";
import { join } from "node:path";
import { envValue } from "../hooks/lib/env-value.mjs";

// A tool is in use when its configuration folder exists; the office only touches the settings of those.
const TOOLS = [
  { name: "Claude Code", folderVariable: "CLAUDE_CONFIG_DIR", folderName: ".claude", settingsFile: "settings.json", installer: "install-claude-hooks.mjs", installArgs: ["--no-open"] },
  { name: "Codex", folderVariable: "CODEX_HOME", folderName: ".codex", settingsFile: "config.toml", installer: "install-codex-notify.mjs", installArgs: [] },
];

export function installedTools({ env, home, exists = existsSync }) {
  return TOOLS
    .map(({ folderVariable, folderName, settingsFile, ...tool }) => {
      const folder = envValue(env, folderVariable) ?? join(home, folderName);
      return { ...tool, folder, settingsPath: join(folder, settingsFile) };
    })
    .filter(({ folder }) => exists(folder));
}
