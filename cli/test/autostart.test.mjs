import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { createAutostart } from "../autostart.mjs";

const NODE = "/opt/node 22/bin/node";
const SCRIPT = "/home/me/a&b/$office/orquestra.mjs";
const ENTRY = "OrquestraOfficeRunner";

function homeFor(t) {
  const home = mkdtempSync(join(tmpdir(), "office-autostart-"));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  return home;
}

async function assertTurnsOnAndOff(autostart, path) {
  assert.equal(await autostart.isOn(), false);
  await autostart.turnOn();
  assert.equal(await autostart.isOn(), true);
  const content = readFileSync(path, "utf8");
  await autostart.turnOff();
  await autostart.turnOff();
  assert.equal(existsSync(path), false);
  return content;
}

test("on macOS a LaunchAgent starts the runner, with your PATH so it finds the claude command", async (t) => {
  const home = homeFor(t);
  const autostart = createAutostart({ platform: "darwin", env: { PATH: "/opt/bin:/usr/bin" }, home, nodePath: NODE, scriptPath: SCRIPT });

  const plist = await assertTurnsOnAndOff(autostart, join(home, "Library", "LaunchAgents", "office.orquestra.runner.plist"));

  assert.match(plist, /<string>\/opt\/node 22\/bin\/node<\/string><string>\/home\/me\/a&amp;b\/\$office\/orquestra\.mjs<\/string><string>runner<\/string>/);
  assert.match(plist, /<key>PATH<\/key><string>\/opt\/bin:\/usr\/bin<\/string>/);
});

test("on Linux a desktop entry starts the runner, with special characters escaped", async (t) => {
  const home = homeFor(t);
  const autostart = createAutostart({ platform: "linux", env: {}, home, nodePath: NODE, scriptPath: SCRIPT });

  const entry = await assertTurnsOnAndOff(autostart, join(home, ".config", "autostart", "orquestra-office-runner.desktop"));

  assert.ok(entry.includes(String.raw`Exec="/opt/node 22/bin/node" "/home/me/a&b/\\$office/orquestra.mjs" runner`), entry);
});

test("on Windows the runner goes into your user's Run key, and is taken out only when it is there", async () => {
  const entries = new Map();
  const calls = [];
  const run = async (command, args) => {
    calls.push([command, args[0]]);
    if (args[0] === "add") entries.set(args[3], args[args.indexOf("/d") + 1]);
    if (args[0] === "delete") entries.delete(args[3]);
    return args[0] !== "query" || entries.has(args[3]);
  };
  const autostart = createAutostart({ platform: "win32", env: {}, home: "", nodePath: "C:\\Program Files\\nodejs\\node.exe", scriptPath: "C:\\my office\\orquestra.mjs", run });

  assert.equal(await autostart.turnOff(), true);
  assert.deepEqual(calls, [["reg", "query"]]);
  assert.equal(await autostart.turnOn(), true);
  assert.equal(entries.get(ENTRY), '"C:\\Program Files\\nodejs\\node.exe" "C:\\my office\\orquestra.mjs" runner');
  assert.equal(await autostart.isOn(), true);
  assert.equal(await autostart.turnOff(), true);
  assert.equal(await autostart.isOn(), false);
});
