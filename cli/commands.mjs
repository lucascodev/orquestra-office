import { RUNNER_STATE } from "./runner-process.mjs";

const NO_TOOL = "Neither Claude Code nor Codex was found for your user. Open one of them once and run this again.";
const NO_DOCKER = "Docker did not answer. Open Docker Desktop (or start the Docker service) and run this again. Nothing was changed.";
const AUTOSTART_HINT = "The collector comes back with Docker. To have the runner come back too, run: node orquestra.mjs autostart";

const onOrOff = (isOn) => (isOn ? "on" : "off");

// Every command returns whether it did all it had to do.
export function createCommands({ tools, steps, runner, autostart, say }) {
  const RUNNER_MESSAGE = {
    [RUNNER_STATE.STARTED]: "Runner: on.",
    [RUNNER_STATE.ALREADY_ON]: "Runner: it was already on.",
    [RUNNER_STATE.FAILED]: `Runner: it did not answer. The rest of the office works without it; the reason is in ${runner.logFile}`,
    [RUNNER_STATE.STOPPED]: "Runner: stopped.",
    [RUNNER_STATE.OFF]: "Runner: it was not on.",
    [RUNNER_STATE.NOT_OURS]: "Runner: it was started another way, so it was left on. Stop it where you started it.",
  };

  function failWith(reason) {
    say(reason);
    return false;
  }

  async function startRunner() {
    const state = await runner.start();
    say(RUNNER_MESSAGE[state]);
    return state !== RUNNER_STATE.FAILED;
  }

  async function stopRunner() {
    const state = await runner.stop();
    say(RUNNER_MESSAGE[state]);
    return state === RUNNER_STATE.STOPPED || state === RUNNER_STATE.OFF;
  }

  // One tool whose settings the installer refuses does not keep the office from the other one.
  async function installHooks(found) {
    let installed = 0;
    for (const tool of found) {
      say(`Installing the ${tool.name} hooks in ${tool.settingsPath}, with a backup of the file.`);
      if (await steps.installHooks(tool)) installed += 1;
      else say(`The ${tool.name} hooks were not installed; the reason is above.`);
    }
    return installed > 0;
  }

  // Docker is checked first, so a machine that cannot run the office keeps its settings untouched. The hooks come before
  // the collector because they create the secret it mounts.
  async function start({ isLan = false } = {}) {
    const found = tools();
    if (found.length === 0) return failWith(NO_TOOL);
    if (!(await steps.isDockerUp())) return failWith(NO_DOCKER);
    if (!(await installHooks(found))) return false;
    if (!(await steps.startCollector({ isLan }))) return failWith("The collector did not start; the reason is above.");
    if (!(await steps.isCollectorReady())) return failWith("The collector started but does not answer. See: docker compose logs office");
    const isRunnerOn = await startRunner();
    const isOpened = await steps.openOffice();
    if (!(await autostart.isOn())) say(AUTOSTART_HINT);
    return isRunnerOn && isOpened;
  }

  async function stop() {
    const isRunnerStopped = await stopRunner();
    return (await steps.stopCollector()) && isRunnerStopped;
  }

  async function status() {
    const [isCollectorUp, isRunnerOn, isAutostartOn] = await Promise.all([steps.isCollectorUp(), runner.isOn(), autostart.isOn()]);
    say(`Collector: ${onOrOff(isCollectorUp)}`);
    say(`Runner: ${onOrOff(isRunnerOn)}`);
    say(`Runner starts when you log in: ${isAutostartOn ? "yes" : "no"}`);
    return true;
  }

  async function turnAutostartOn() {
    const isTurnedOn = await autostart.turnOn();
    say(isTurnedOn ? "The runner will start when you log in." : "The runner could not be added to your login items.");
    return isTurnedOn && startRunner();
  }

  async function turnAutostartOff() {
    const isTurnedOff = await autostart.turnOff();
    say(isTurnedOff ? "The runner no longer starts when you log in." : "The runner could not be taken out of your login items.");
    return isTurnedOff;
  }

  async function uninstall() {
    const results = [await turnAutostartOff(), await stopRunner()];
    for (const tool of tools()) results.push(await steps.removeHooks(tool));
    results.push(await steps.removeCollector());
    say("The office's data is still in the office-data volume, and its secret in ~/.orquestra-office. The README says how to delete both.");
    return results.every(Boolean);
  }

  return { start, stop, status, autostart: turnAutostartOn, "autostart off": turnAutostartOff, uninstall, runner: startRunner };
}
