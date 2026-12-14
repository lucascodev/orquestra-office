import { createRunnerAuth } from "./auth/runner-auth.js";
import { createClaudeLauncher } from "./claude/claude-process.js";
import { createPluginCli } from "./claude/plugin-cli.js";
import { createPluginRoutes } from "./http/plugin-routes.js";
import { readJsonBody } from "./http/request-guard.js";
import { createServer } from "./http/server.js";
import { isDirectory } from "./infra/is-directory.js";
import { createOfficeSecretFile } from "./infra/office-secret-file.js";
import { readUserSkills } from "./infra/user-skills.js";
import { createPluginCatalog } from "./plugins/plugin-catalog.js";
import { createSessionRegistry } from "./sessions/session-registry.js";

const NO_SKILLS = () => [];

// Tests pass startProcess to stand in for Claude Code, and pluginCli for its plugin commands; everyone else gets the real
// ones built from claude. officePluginDir is the office's plugin in this repository, loaded only where it is not installed.
export function createRunner({
  allowedOrigins, claude = {}, startProcess = null, secretFile = null, officePluginDir = "", skillsDir = "", pluginCli = createPluginCli({ command: claude.command }),
}) {
  const catalog = createPluginCatalog({ cli: pluginCli, pluginDir: officePluginDir, userSkills: skillsDir ? () => readUserSkills(skillsDir) : NO_SKILLS });
  const launch = startProcess ?? createClaudeLauncher({ ...claude, extraArgs: catalog.officePluginArgs });
  const registry = createSessionRegistry({ startProcess: launch, isDirectory });
  const runnerAuth = createRunnerAuth({ readOfficeKey: createOfficeSecretFile(secretFile) });
  const server = createServer({ registry, allowedOrigins, runnerAuth, pluginRoutes: createPluginRoutes({ catalog, readJsonBody }) });

  return { server, ready: () => catalog.refresh(), stop: () => registry.stopAll() };
}
