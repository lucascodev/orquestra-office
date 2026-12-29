import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { runnerEnvironment } from "../runner-environment.mjs";
import { createRunnerProcess, RUNNER_STATE } from "../runner-process.mjs";

const LOOPBACK = "127.0.0.1";

function folderFor(t) {
  const dir = mkdtempSync(join(tmpdir(), "office-runner-"));
  // The stopped process may hold its log for a moment more on Windows.
  t.after(() => rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 }));
  return dir;
}

async function freePort() {
  const server = createServer();
  await new Promise((resolve) => server.listen(0, LOOPBACK, resolve));
  const { port } = server.address();
  await new Promise((resolve) => server.close(resolve));
  return port;
}

// A program that answers like the runner, so no test starts the real one nor reaches the one you may have on.
async function fakeRunnerIn(dir) {
  const port = await freePort();
  const mainPath = join(dir, "fake-runner.mjs");
  writeFileSync(mainPath, `import { createServer } from "node:http";
console.log("fake runner on");
createServer((req, res) => res.end(JSON.stringify({ ok: true, pid: process.pid }))).listen(${port}, "${LOOPBACK}");
setTimeout(() => process.exit(0), 30_000);
`);
  return { mainPath, url: `http://${LOOPBACK}:${port}` };
}

const processFor = (dir, options) => createRunnerProcess({ officeHome: join(dir, "home"), nodePath: process.execPath, cwd: dir, env: process.env, ...options });

test("the runner is started once in the background, with a log, and stopped by the same command", async (t) => {
  const dir = folderFor(t);
  const runner = processFor(dir, await fakeRunnerIn(dir));

  assert.equal(await runner.isOn(), false);
  assert.equal(await runner.start(), RUNNER_STATE.STARTED);
  assert.equal(await runner.start(), RUNNER_STATE.ALREADY_ON);
  assert.match(readFileSync(runner.logFile, "utf8"), /fake runner on/);
  assert.equal(await runner.stop(), RUNNER_STATE.STOPPED);
  assert.equal(await runner.stop(), RUNNER_STATE.OFF);
  assert.equal(existsSync(join(dir, "home", "runner.pid")), false);
});

test("a runner this command did not start is never stopped", async (t) => {
  const dir = folderFor(t);
  const { url, mainPath } = await fakeRunnerIn(dir);
  const server = createServer((req, res) => res.end(JSON.stringify({ ok: true, pid: process.pid })));
  await new Promise((resolve) => server.listen(Number(new URL(url).port), LOOPBACK, resolve));
  t.after(() => server.close());
  const stopped = [];

  const runner = processFor(dir, { url, mainPath, stopProcess: (pid) => stopped.push(pid) });

  assert.equal(await runner.stop(), RUNNER_STATE.NOT_OURS);
  assert.deepEqual(stopped, []);
});

test("started from inside a Claude Code session, the runner gets your settings but not the session's variables", () => {
  const yours = { PATH: "/bin", CLAUDE_CONFIG_DIR: "/c", CLAUDE_BIN: "/claude", CLAUDE_CODE_GIT_BASH_PATH: "/bash", CLAUDE_CODE_USE_BEDROCK: "1" };

  assert.deepEqual(runnerEnvironment({ ...yours, CLAUDECODE: "1", CLAUDE_CODE_SESSION_ID: "s", CLAUDE_CODE_ENTRYPOINT: "cli", CLAUDE_PID: "9" }), yours);
  assert.deepEqual(runnerEnvironment({ ...yours, CLAUDE_CODE_MAX_OUTPUT_TOKENS: "9" }), { ...yours, CLAUDE_CODE_MAX_OUTPUT_TOKENS: "9" });
});
