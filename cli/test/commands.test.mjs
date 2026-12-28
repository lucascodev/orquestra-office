import assert from "node:assert/strict";
import { test } from "node:test";
import { createCommands } from "../commands.mjs";
import { RUNNER_STATE } from "../runner-process.mjs";

const CLAUDE = { name: "Claude Code", settingsPath: "/home/me/.claude/settings.json" };
const CODEX = { name: "Codex", settingsPath: "/home/me/.codex/config.toml" };

// Stands in for every program the commands run, writing down the order they were asked for.
function officeWith({ found = [CLAUDE, CODEX], failing = [], runnerStart = RUNNER_STATE.STARTED, runnerStop = RUNNER_STATE.STOPPED, isAutostartOn = false } = {}) {
  const done = [];
  const said = [];
  const step = (name) => async (argument) => {
    const label = argument?.name ? `${name} ${argument.name}` : name;
    done.push(argument?.isLan ? `${label} lan` : label);
    return !failing.includes(label);
  };
  const commands = createCommands({
    tools: () => found,
    steps: Object.fromEntries(["isDockerUp", "installHooks", "removeHooks", "startCollector", "stopCollector", "removeCollector", "isCollectorUp", "isCollectorReady", "openOffice"].map((name) => [name, step(name)])),
    runner: {
      logFile: "/home/me/.orquestra-office/runner.log",
      isOn: async () => true,
      start: async () => { done.push("runner on"); return runnerStart; },
      stop: async () => { done.push("runner off"); return runnerStop; },
    },
    autostart: { isOn: async () => isAutostartOn, turnOn: step("autostart on"), turnOff: step("autostart off") },
    say: (text) => said.push(text),
  });
  return { commands, done, said };
}

test("start installs the hooks, which create the secret, before the collector that mounts it, and opens the office last", async () => {
  const { commands, done } = officeWith();

  assert.equal(await commands.start(), true);
  assert.deepEqual(done, ["isDockerUp", "installHooks Claude Code", "installHooks Codex", "startCollector", "isCollectorReady", "runner on", "openOffice"]);
});

test("without Docker nothing of yours is touched", async () => {
  const { commands, done, said } = officeWith({ failing: ["isDockerUp"] });

  assert.equal(await commands.start(), false);
  assert.deepEqual(done, ["isDockerUp"]);
  assert.match(said.join("\n"), /Docker did not answer/);
});

test("without Claude Code and Codex there is nothing to install", async () => {
  const { commands, done } = officeWith({ found: [] });

  assert.equal(await commands.start(), false);
  assert.deepEqual(done, []);
});

test("a tool whose settings the installer refuses does not keep the office from the other one", async () => {
  const one = officeWith({ failing: ["installHooks Codex"] });
  const none = officeWith({ found: [CODEX], failing: ["installHooks Codex"] });

  assert.equal(await one.commands.start(), true);
  assert.ok(one.done.includes("openOffice"));
  assert.equal(await none.commands.start(), false);
  assert.ok(!none.done.includes("startCollector"));
});

test("a runner that does not start leaves the office open and says where the reason is", async () => {
  const { commands, done, said } = officeWith({ runnerStart: RUNNER_STATE.FAILED });

  assert.equal(await commands.start(), false);
  assert.ok(done.includes("openOffice"));
  assert.match(said.join("\n"), /runner\.log/);
});

test("the local network is served only when asked for", async () => {
  const { commands, done } = officeWith();

  await commands.start({ isLan: true });

  assert.ok(done.includes("startCollector lan"));
});

test("start mentions autostart only while it is off", async () => {
  const off = officeWith();
  const on = officeWith({ isAutostartOn: true });
  await off.commands.start();
  await on.commands.start();

  assert.match(off.said.join("\n"), /orquestra\.mjs autostart/);
  assert.doesNotMatch(on.said.join("\n"), /orquestra\.mjs autostart/);
});

test("a runner started by hand is left on, and stop says so", async () => {
  const { commands, done, said } = officeWith({ runnerStop: RUNNER_STATE.NOT_OURS });

  assert.equal(await commands.stop(), false);
  assert.ok(done.includes("stopCollector"));
  assert.match(said.join("\n"), /left on/);
});

test("uninstall takes out the autostart, the runner, the hooks and the collector", async () => {
  const { commands, done } = officeWith();

  assert.equal(await commands.uninstall(), true);
  assert.deepEqual(done, ["autostart off", "runner off", "removeHooks Claude Code", "removeHooks Codex", "removeCollector"]);
});
