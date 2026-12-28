import assert from "node:assert/strict";
import { join } from "node:path";
import { test } from "node:test";
import { createOfficeSteps } from "../office-steps.mjs";
import { installedTools } from "../tools.mjs";

const OFFICE_DIR = "/office";
const NODE = "/node";
const HOME = "/home/me";

function recordedSteps() {
  const calls = [];
  const run = async (command, args) => { calls.push([command, ...args]); return true; };
  return { calls, steps: createOfficeSteps({ officeDir: OFFICE_DIR, nodePath: NODE, runShown: run, runQuietly: run, fetchHealth: async () => ({ ok: true }) }) };
}

test("only the tools with a settings folder are touched, and the folder variables are honored", () => {
  const claudeOnly = installedTools({ env: {}, home: HOME, exists: (path) => path === join(HOME, ".claude") });
  const moved = installedTools({ env: { CODEX_HOME: "/elsewhere" }, home: HOME, exists: (path) => path === "/elsewhere" });

  assert.deepEqual(claudeOnly.map(({ name, settingsPath }) => [name, settingsPath]), [["Claude Code", join(HOME, ".claude", "settings.json")]]);
  assert.deepEqual(moved.map(({ name, settingsPath }) => [name, settingsPath]), [["Codex", join("/elsewhere", "config.toml")]]);
});

test("the installer is told not to open the browser, since the collector is not up yet", async () => {
  const { calls, steps } = recordedSteps();
  const [claude] = installedTools({ env: {}, home: HOME, exists: () => true });

  await steps.installHooks(claude);
  await steps.removeHooks(claude);

  const installer = join(OFFICE_DIR, "hooks", "install-claude-hooks.mjs");
  assert.deepEqual(calls, [[NODE, installer, "--no-open"], [NODE, installer, "--remove"]]);
});

test("the local network file is added to Compose only when asked for", async () => {
  const { calls, steps } = recordedSteps();

  await steps.startCollector({ isLan: false });
  await steps.startCollector({ isLan: true });

  assert.deepEqual(calls, [
    ["docker", "compose", "up", "-d", "--build"],
    ["docker", "compose", "-f", "compose.yaml", "-f", "compose.lan.yaml", "up", "-d", "--build"],
  ]);
});
