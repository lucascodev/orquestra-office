import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { connectToBrowser } from "./cdp-connection.mjs";
import { openPage } from "./page.mjs";

const START_TIMEOUT_MS = 30_000;
const LISTENING = /DevTools listening on (ws:\/\/\S+)/;
// The CI machine has no graphics card: SwiftShader draws the 3D map on the processor.
const FLAGS = [
  "--headless=new", "--remote-debugging-port=0", "--no-first-run", "--no-default-browser-check", "--disable-extensions",
  "--disable-background-networking", "--disable-component-update", "--mute-audio", "--hide-scrollbars",
  "--use-angle=swiftshader", "--enable-unsafe-swiftshader",
];

function debuggerUrlOf(chrome) {
  return new Promise((resolve, reject) => {
    let output = "";
    const timer = setTimeout(() => reject(new Error(`Chrome did not start in time:\n${output}`)), START_TIMEOUT_MS);
    const fail = (error) => {
      clearTimeout(timer);
      reject(error);
    };
    chrome.once("error", fail);
    chrome.once("exit", (code) => fail(new Error(`Chrome closed with code ${code} before starting:\n${output}`)));
    chrome.stderr.on("data", (chunk) => {
      output += chunk;
      const url = LISTENING.exec(output)?.[1];
      if (!url) return;
      clearTimeout(timer);
      resolve(url);
    });
  });
}

/** Chrome without a window, on a profile of its own that is thrown away at the end. */
export async function launchBrowser(chromePath) {
  const profile = await mkdtemp(join(tmpdir(), "orquestra-e2e-"));
  const chrome = spawn(chromePath, [...FLAGS, `--user-data-dir=${profile}`, "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
  const removeProfile = () => rm(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });

  let connection;
  try {
    connection = await connectToBrowser(await debuggerUrlOf(chrome));
  } catch (error) {
    chrome.kill();
    await removeProfile();
    throw error;
  }

  async function close() {
    const hasExited = chrome.exitCode === null ? once(chrome, "exit") : null;
    await connection.send("Browser.close").catch(() => chrome.kill());
    await hasExited;
    connection.close();
    await removeProfile();
  }

  return { open: (options) => openPage(connection, options), close };
}
