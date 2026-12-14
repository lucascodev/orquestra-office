import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createPluginCli } from "../src/claude/plugin-cli.js";
import { createRunner } from "../src/composition.js";
import { readUserSkills } from "../src/infra/user-skills.js";
import { PLUGIN_OUTCOME, createPluginCatalog } from "../src/plugins/plugin-catalog.js";
import { OFFICE_PLUGIN_ID, isMarketplaceSource, isPluginId, officePluginArgsFor, searchPlugins } from "../src/plugins/plugin-rules.js";
import { fakeClaudeLauncher } from "./support/fake-claude-process.js";
import { listenOnFetchablePort } from "./support/listen-on-fetchable-port.js";
import { processWideSecretFile, runnerTokenOf } from "./support/runner-token.js";

const OFFICE = "http://localhost:8420";
const PLUGIN_DIR = "C:/repo/mod/orquestra-office";
const AVAILABLE = [
  { pluginId: "figma@official", name: "figma", description: "Design to code", marketplaceName: "official", installCount: 900 },
  { pluginId: "aseprite@art", name: "aseprite", description: "Pixel art in Aseprite", marketplaceName: "art", installCount: 50 },
  { pluginId: "bad id", name: "bad" },
];

function fakeCli({ installed = [], failInstall = false } = {}) {
  const calls = [];
  let list = installed;
  return {
    calls,
    installed: async () => list,
    catalog: async () => { calls.push(["catalog"]); return { installed: list, available: AVAILABLE }; },
    install: async (id) => {
      calls.push(["install", id]);
      if (failInstall) throw new Error("network down");
      list = [...list, { id, version: "1.0.0", scope: "user", enabled: true }];
    },
    setEnabled: async (id, isEnabled) => { calls.push([isEnabled ? "enable" : "disable", id]); list = list.map((plugin) => (plugin.id === id ? { ...plugin, enabled: isEnabled } : plugin)); },
    addMarketplace: async (source) => { calls.push(["marketplace", source]); },
  };
}

test("a plugin id is name@marketplace, and a marketplace comes from GitHub or https, never from this disk", () => {
  assert.equal(isPluginId("figma@claude-plugins-official"), true);
  for (const id of ["figma", "a b@c", "figma@x;rm", "", 7]) assert.equal(isPluginId(id), false, String(id));
  assert.equal(isMarketplaceSource("anthropics/claude-plugins"), true);
  assert.equal(isMarketplaceSource("https://example.com/marketplace.json"), true);
  for (const source of ["http://example.com/m.json", "C:/plugins", "../mine", "file:///etc", "https://user:pw@example.com/m.json", "--scope"]) {
    assert.equal(isMarketplaceSource(source), false, source);
  }
});

test("nothing that looks like an option of Claude Code's command line passes for a plugin or a marketplace", () => {
  for (const id of ["--scope@user", "-y@x", "figma@-x"]) assert.equal(isPluginId(id), false, id);
  for (const source of ["--help/x", "-x/repo", "owner/-x"]) assert.equal(isMarketplaceSource(source), false, source);
});

test("the plugin commands run without a shell, with the user scope and the arguments in order", () => {
  const runs = [];
  const cli = createPluginCli({ command: "claude", run: (command, args, options, done) => { runs.push({ command, args, shell: options.shell }); done(null, "{}", ""); } });
  cli.install("figma@official");
  cli.setEnabled("figma@official", false);
  cli.addMarketplace("someone/plugins");
  assert.deepEqual(runs.map(({ args }) => args), [
    ["plugin", "install", "figma@official", "--scope", "user", "-y"],
    ["plugin", "disable", "figma@official", "--scope", "user"],
    ["plugin", "marketplace", "add", "someone/plugins", "--scope", "user"],
  ]);
  assert.ok(runs.every(({ command, shell }) => command === "claude" && !shell));
});

test("the office's plugin is loaded by folder only while it is not installed", () => {
  assert.deepEqual(officePluginArgsFor({ installedIds: new Set(), pluginDir: PLUGIN_DIR }), ["--plugin-dir", PLUGIN_DIR]);
  assert.deepEqual(officePluginArgsFor({ installedIds: new Set([OFFICE_PLUGIN_ID]), pluginDir: PLUGIN_DIR }), []);
  assert.deepEqual(officePluginArgsFor({ installedIds: new Set(), pluginDir: "" }), []);
});

test("the search matches every word asked, the most installed first", () => {
  const plugins = [{ name: "a", description: "pixel art", marketplace: "m", installCount: 1 }, { name: "b", description: "Pixel editor art", marketplace: "m", installCount: 5 }, { name: "c", description: "code", marketplace: "m", installCount: 9 }];
  assert.deepEqual(searchPlugins(plugins, "art pixel").map(({ name }) => name), ["b", "a"]);
  assert.deepEqual(searchPlugins(plugins, "").map(({ name }) => name), ["c", "b", "a"]);
});

test("the overview lists what is installed, what can be installed, the user's skills and whether the office's plugin is in", async () => {
  const catalog = createPluginCatalog({ cli: fakeCli({ installed: [{ id: OFFICE_PLUGIN_ID, version: "0.2.0", scope: "user", enabled: true }] }), userSkills: () => [{ name: "log-session", description: "x" }] });
  const overview = await catalog.overview("pixel");
  assert.deepEqual(overview.installed.map(({ id, isEnabled }) => [id, isEnabled]), [[OFFICE_PLUGIN_ID, true]]);
  assert.deepEqual(overview.available.map(({ id }) => id), ["aseprite@art"]);
  assert.deepEqual([overview.office.isInstalled, overview.skills[0].name], [true, "log-session"]);
});

test("only a plugin the catalog lists is installed, once installed it changes the next session, and a failure is reported", async () => {
  const cli = fakeCli();
  const catalog = createPluginCatalog({ cli, pluginDir: PLUGIN_DIR });
  await catalog.refresh();
  assert.deepEqual(catalog.officePluginArgs(), ["--plugin-dir", PLUGIN_DIR]);
  assert.equal((await catalog.install("evil@nowhere")).outcome, PLUGIN_OUTCOME.UNKNOWN);
  assert.equal((await catalog.install("not an id")).outcome, PLUGIN_OUTCOME.INVALID);
  assert.equal((await catalog.install("figma@official")).outcome, PLUGIN_OUTCOME.DONE);
  assert.deepEqual(cli.calls.filter(([kind]) => kind === "install"), [["install", "figma@official"]]);
  assert.equal((await catalog.overview("figma")).available[0].isInstalled, true);

  const failing = createPluginCatalog({ cli: fakeCli({ failInstall: true }) });
  assert.deepEqual(await failing.install("figma@official"), { outcome: PLUGIN_OUTCOME.FAILED, error: "network down" });
});

test("turning a plugin on or off needs it installed, and adding a marketplace refreshes the catalog", async () => {
  const cli = fakeCli({ installed: [{ id: "figma@official", enabled: true }] });
  const catalog = createPluginCatalog({ cli });
  assert.equal((await catalog.setEnabled("aseprite@art", false)).outcome, PLUGIN_OUTCOME.UNKNOWN);
  assert.equal((await catalog.setEnabled("figma@official", false)).outcome, PLUGIN_OUTCOME.DONE);
  assert.equal((await catalog.overview("")).installed[0].isEnabled, false);
  assert.equal((await catalog.addMarketplace("C:/plugins")).outcome, PLUGIN_OUTCOME.INVALID);
  await catalog.overview("");
  assert.equal((await catalog.addMarketplace("someone/plugins")).outcome, PLUGIN_OUTCOME.DONE);
  await catalog.overview("");
  assert.equal(cli.calls.filter(([kind]) => kind === "catalog").length, 2);
});

test("the user's skills are read by name and description from their folders, and a missing folder means none", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "runner-skills-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  mkdirSync(join(dir, "log-session"));
  writeFileSync(join(dir, "log-session", "SKILL.md"), "---\nname: log-session\ndescription: \"Registra a sessão\"\n---\n# corpo");
  mkdirSync(join(dir, "sem-arquivo"));
  assert.deepEqual(readUserSkills(dir), [{ name: "log-session", description: "Registra a sessão" }]);
  assert.deepEqual(readUserSkills(join(dir, "nada")), []);
});

test("the plugin routes need the runner's token and answer with the catalog", async () => {
  const cli = fakeCli();
  const runner = createRunner({ allowedOrigins: [OFFICE], startProcess: fakeClaudeLauncher().startProcess, secretFile: processWideSecretFile(), pluginCli: cli });
  const base = await listenOnFetchablePort(runner.server);
  try {
    assert.equal((await fetch(`${base}/plugins`, { headers: { Origin: OFFICE } })).status, 401);
    const token = await runnerTokenOf(base, OFFICE);
    const headers = { Authorization: `Bearer ${token}`, Origin: OFFICE, "Content-Type": "application/json" };
    const overview = await (await fetch(`${base}/plugins?q=figma`, { headers })).json();
    assert.deepEqual(overview.available.map(({ id }) => id), ["figma@official"]);
    const installed = await fetch(`${base}/plugins/install`, { method: "POST", headers, body: JSON.stringify({ pluginId: "figma@official" }) });
    assert.equal(installed.status, 200);
    const refused = await fetch(`${base}/plugins/marketplaces`, { method: "POST", headers, body: JSON.stringify({ source: "../mine" }) });
    assert.equal(refused.status, 400);
  } finally { runner.server.closeAllConnections(); runner.server.close(); }
});
