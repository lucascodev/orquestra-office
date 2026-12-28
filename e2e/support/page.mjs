import { setTimeout as sleep } from "node:timers/promises";

const WAIT_TIMEOUT_MS = 30_000;
const POLL_MS = 100;
const DESKTOP = Object.freeze({ width: 1280, height: 800, isPhone: false });
const KEY_CODES = { Escape: 27, Enter: 13 };

const describeException = ({ exceptionDetails: details }) => details.exception?.description ?? details.text;
const describeConsole = ({ args }) => args.map((arg) => arg.value ?? arg.description ?? arg.type).join(" ");

// Uncaught exceptions, console.error and what the browser itself reports: a file that did not load, a blocked request.
const PROBLEMS = {
  "Runtime.exceptionThrown": describeException,
  "Runtime.consoleAPICalled": (params) => (params.type === "error" ? describeConsole(params) : null),
  "Log.entryAdded": ({ entry }) => (entry.level === "error" ? `${entry.text} ${entry.url ?? ""}`.trim() : null),
};

// Run in the page: where to click, or null while the element is missing, hidden or under something else.
function clickPointOf(selector) {
  const element = document.querySelector(selector);
  if (!element) return null;
  element.scrollIntoView({ block: "nearest", inline: "nearest" });
  const { left, top, width, height } = element.getBoundingClientRect();
  const point = { x: left + width / 2, y: top + height / 2 };
  return width > 0 && height > 0 && element.contains(document.elementFromPoint(point.x, point.y)) ? point : null;
}

/** One tab, driven with real mouse and keyboard events, that remembers every error the page had. */
export async function openPage(connection, { url, viewport = DESKTOP, beforeLoad = null }) {
  const { targetId } = await connection.send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await connection.send("Target.attachToTarget", { targetId, flatten: true });
  const send = (method, params) => connection.send(method, params, sessionId);
  const problems = [];

  connection.onEvent((event) => {
    if (event.sessionId !== sessionId) return;
    const problem = PROBLEMS[event.method]?.(event.params);
    if (problem) problems.push(problem);
  });

  async function evaluate(fn, ...args) {
    const answer = await send("Runtime.evaluate", {
      expression: `(${fn})(...${JSON.stringify(args)})`, awaitPromise: true, returnByValue: true,
    });
    if (answer.exceptionDetails) throw new Error(describeException(answer));
    return answer.result.value;
  }

  async function waitFor(what, fn, ...args) {
    const deadline = Date.now() + WAIT_TIMEOUT_MS;
    while (Date.now() < deadline) {
      const value = await evaluate(fn, ...args);
      if (value) return value;
      await sleep(POLL_MS);
    }
    throw new Error(`timed out waiting for ${what}${problems.length ? `; page errors: ${problems.join(" | ")}` : ""}`);
  }

  async function click(selector) {
    const point = await waitFor(`${selector} to be clickable`, clickPointOf, selector);
    const press = { ...point, button: "left", clickCount: 1 };
    await send("Input.dispatchMouseEvent", { type: "mousePressed", ...press });
    await send("Input.dispatchMouseEvent", { type: "mouseReleased", ...press });
  }

  async function press(key) {
    const params = { key, code: key, windowsVirtualKeyCode: KEY_CODES[key] ?? key.toUpperCase().charCodeAt(0) };
    await send("Input.dispatchKeyEvent", { type: "keyDown", ...params });
    await send("Input.dispatchKeyEvent", { type: "keyUp", ...params });
  }

  const write = (text) => send("Input.insertText", { text });

  async function screenshot() {
    const { data } = await send("Page.captureScreenshot", { format: "png" });
    return data;
  }

  await Promise.all(["Page.enable", "Runtime.enable", "Log.enable"].map((method) => send(method)));
  await send("Emulation.setDeviceMetricsOverride", {
    width: viewport.width, height: viewport.height, deviceScaleFactor: 1, mobile: viewport.isPhone,
  });
  if (beforeLoad) await send("Page.addScriptToEvaluateOnNewDocument", { source: `(${beforeLoad})()` });
  const { errorText } = await send("Page.navigate", { url });
  if (errorText) throw new Error(`could not open ${url}: ${errorText}`);

  return {
    evaluate, waitFor, click, press, write, screenshot,
    problems: () => [...problems],
    close: () => connection.send("Target.closeTarget", { targetId }),
  };
}
