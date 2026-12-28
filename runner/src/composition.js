import { createRunnerAuth } from "./auth/runner-auth.js";
import { createClaudeLauncher } from "./claude/claude-process.js";
import { createPluginCli } from "./claude/plugin-cli.js";
import { createPluginRoutes } from "./http/plugin-routes.js";
import { readJsonBody } from "./http/request-guard.js";
import { createServer } from "./http/server.js";
import { isSameFolder } from "./infra/folder-path.js";
import { isDirectory } from "./infra/is-directory.js";
import { createOfficeSecretFile } from "./infra/office-secret-file.js";
import { createOpenSessionIds } from "./infra/open-session-ids.js";
import { createSessionRecords } from "./infra/session-records.js";
import { createPluginCatalog } from "./plugins/plugin-catalog.js";
import { createRecentSessions, NO_RECENT_SESSIONS } from "./sessions/recent-sessions.js";
import { createSessionRegistry } from "./sessions/session-registry.js";

const recentSessionsIn = (claudeDir) => createRecentSessions({ ...createSessionRecords(claudeDir), readOpenSessionIds: createOpenSessionIds(claudeDir), isSameFolder });

// Tests pass startProcess to stand in for Claude Code, and pluginCli for its plugin commands; everyone else gets the real
// ones built from claude. officePluginDir is the office's plugin in this repository, loaded only where it is not installed.
export function createRunner({
  allowedOrigins, claude = {}, startProcess = null, secretFile = null, claudeDir = null, officePluginDir = "", pluginCli = createPluginCli({ command: claude.command }),
}) {
  const catalog = createPluginCatalog({ cli: pluginCli, pluginDir: officePluginDir });
  const launch = startProcess ?? createClaudeLauncher({ ...claude, extraArgs: catalog.officePluginArgs });
  const registry = createSessionRegistry({ startProcess: launch, isDirectory, recentSessions: claudeDir ? recentSessionsIn(claudeDir) : NO_RECENT_SESSIONS });
  const runnerAuth = createRunnerAuth({ readOfficeKey: createOfficeSecretFile(secretFile) });
  const server = createServer({ registry, allowedOrigins, runnerAuth, pluginRoutes: createPluginRoutes({ catalog, readJsonBody }) });

  return { server, ready: () => catalog.refresh(), stop: () => registry.stopAll() };
}
