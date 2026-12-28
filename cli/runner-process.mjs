import { spawn } from "node:child_process";
import { closeSync, mkdirSync, openSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { runnerEnvironment } from "./runner-environment.mjs";
import { isTrueWithin } from "./wait-until.mjs";

const RUNNER_URL = "http://127.0.0.1:8421";
const PID_FILE_NAME = "runner.pid";
const LOG_FILE_NAME = "runner.log";
const HEALTH_TIMEOUT_MS = 2_000;
const START_LIMIT_MS = 10_000;
const STOP_LIMIT_MS = 10_000;

export const RUNNER_STATE = Object.freeze({ STARTED: "started", ALREADY_ON: "already-on", FAILED: "failed", STOPPED: "stopped", OFF: "off", NOT_OURS: "not-ours" });

// The runner has to be on this machine, not in Docker, because it opens Claude Code in your folders with your login.
export function createRunnerProcess({ officeHome, mainPath, nodePath, cwd, env, url = RUNNER_URL, stopProcess = process.kill }) {
  const pidFile = join(officeHome, PID_FILE_NAME);
  const logFile = join(officeHome, LOG_FILE_NAME);

  async function health() {
    try {
      const answer = await fetch(`${url}/health`, { signal: AbortSignal.timeout(HEALTH_TIMEOUT_MS) });
      return answer.ok ? await answer.json() : null;
    } catch {
      return null;
    }
  }

  const isOn = async () => (await health()) !== null;

  function recordedPid() {
    try {
      return Number(readFileSync(pidFile, "utf8"));
    } catch {
      return null;
    }
  }

  function launch() {
    mkdirSync(officeHome, { recursive: true });
    const log = openSync(logFile, "w");
    const child = spawn(nodePath, [mainPath], { cwd, env: runnerEnvironment(env), detached: true, windowsHide: true, stdio: ["ignore", log, log] });
    closeSync(log);
    child.on("error", () => {});
    child.unref();
    if (child.pid) writeFileSync(pidFile, String(child.pid));
  }

  async function start() {
    if (await isOn()) return RUNNER_STATE.ALREADY_ON;
    launch();
    return (await isTrueWithin(isOn, START_LIMIT_MS)) ? RUNNER_STATE.STARTED : RUNNER_STATE.FAILED;
  }

  // The number in the file may by now belong to another program, so only the process that answers as the runner is stopped.
  async function stop() {
    const running = await health();
    if (!running) return RUNNER_STATE.OFF;
    if (!Number.isInteger(running.pid) || running.pid !== recordedPid()) return RUNNER_STATE.NOT_OURS;
    stopProcess(running.pid, "SIGTERM");
    if (!(await isTrueWithin(async () => !(await isOn()), STOP_LIMIT_MS))) return RUNNER_STATE.FAILED;
    rmSync(pidFile, { force: true });
    return RUNNER_STATE.STOPPED;
  }

  return { start, stop, isOn, logFile };
}
