import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { launchBrowser } from "../support/browser.mjs";
import { findChrome } from "../support/chrome-path.mjs";
import { areApart, countMapColors, ENGLISH, findOverflow, openDemoOffice, PHONE, PORTUGUESE, readTexts, waitForSheet, waitUntilClosed, waitUntilHidden, waitUntilOpen } from "../support/office-page.mjs";
import { startOffice } from "../support/office-server.mjs";
import { FIRST_NAMES } from "../../web/scripts/data/first-names.js";

const MIN_MAP_COLORS = 500;
const DIALOGS = [
  { name: "search", dialog: '[data-slot="search"]', opener: "[data-open-search]" },
  { name: "memory", dialog: "#memory", opener: "[data-open-memory]", closer: "[data-memory-close]" },
  { name: "documentation", dialog: "#library", opener: "[data-open-library]", closer: "[data-library-close]" },
  { name: "agents and skills", dialog: "#toolbox", opener: "[data-open-toolbox]", closer: "[data-toolbox-close]" },
  { name: "notices", dialog: "#notices", opener: "[data-open-notices]", closer: "[data-notices-close]" },
  { name: "shortcuts", dialog: "#shortcuts", opener: '[data-camera="shortcuts"]', closer: "[data-shortcuts-close]" },
];
const PHONE_TABS = ["agents", "rooms", "day", "accounts", "legend"];
const PHONE_DIALOGS = DIALOGS.filter(({ name }) => ["documentation", "agents and skills", "notices"].includes(name));
const WORK_TABS = ["todos", "plan", "tests", "changes", "now"];
// Common words that English does not have, and the letters that only the Portuguese texts use.
const PORTUGUESE_WORDS = /[ãõçáàâéêíóôú]|\b(?:de|da|dos|das|em|na|para|sem|um|uma|que|agente|projeto|arquivo|pedido|nota|tarefa|ficha|fechar|abrir|voltar|agora|hoje)\b/i;
const SAME_IN_BOTH = [...FIRST_NAMES, "Café"];
const SHARED_WORDS = new RegExp(`(?<!\\p{L})(?:${SAME_IN_BOTH.join("|")})(?!\\p{L})`, "gu");
const FIRST_AGENT = '[data-slot="agents"] [data-agent]';
const SHARED_FILE_AGENT = '[data-slot="agents"] [data-agent="claude:d2"]';
const NEW_SESSION = "#new-session";
const FIRST_ISLAND = '[data-slot="rooms"] [data-project]';
const ISLAND_WITH_SESSIONS = '[data-slot="rooms"] [data-project="c:/projetos/orquestra"]';
const ALERT = '[data-slot="alert"]';
const AWAY = '[data-slot="away"]';
const DRAWER = '[data-slot="drawer"]';
const FOLLOWING = '[data-slot="following"]';
const NEIGHBOUR_PANELS = [[".hq-capsule", ".hq-accounts"], [".hq-agents", ".hq-legend"]];

const chromePath = findChrome();
const isOptional = !process.env.CI;
const skip = !chromePath && isOptional ? "Chrome not found: set CHROME_PATH to run the browser tests" : false;

// Runs before the page: the person is somewhere else, and notifications are kept in a list instead of shown.
function standInAnotherTab() {
  document.hasFocus = () => false;
  window.shownNotices = [];
  window.Notification = class extends EventTarget {
    static permission = "granted";
    constructor(title, options) {
      super();
      Object.assign(this, { title, ...options });
      window.shownNotices.push(this);
    }
    close() {}
  };
}

function lookAnHourAgo() {
  localStorage.setItem("office.lastSeen.demo", String(Date.now() - 60 * 60_000));
  document.hasFocus = () => true;
}

// Fonts change from one system to another, and some are this much wider than the one the page was drawn with.
function useWiderLetters() {
  addEventListener("DOMContentLoaded", () => {
    const style = document.createElement("style");
    style.textContent = "* { letter-spacing: 0.08em !important; }";
    document.head.append(style);
  });
}

// Runs before the page: keeps the names of the map that could be seen before having a place, which is the corner of the screen.
function noteNamesWithoutPlace() {
  window.namesWithoutPlace = [];
  const isName = (node) => node.matches?.(".name-tag, .area-label");
  new MutationObserver((changes) => {
    const added = changes.flatMap(({ addedNodes }) => [...addedNodes]);
    window.namesWithoutPlace.push(...added.filter((node) => isName(node) && !node.hidden && !node.style.left).map((node) => node.textContent));
  }).observe(document, { childList: true, subtree: true });
}

describe("the office page in a real browser", { skip }, () => {
  let office;
  let browser;

  before(async () => {
    assert.ok(chromePath, "Chrome not found: on CI the browser tests must run");
    office = await startOffice();
    browser = await launchBrowser(chromePath);
  });

  after(() => Promise.all([browser?.close(), office?.stop()]));

  async function withPage(viewport, check, { beforeLoad, language } = {}) {
    const page = await openDemoOffice({ browser, office, viewport, beforeLoad, language });
    try {
      await check(page);
      assert.deepEqual(page.problems(), [], "the page had errors");
    } finally {
      await page.close();
    }
  }

  test("draws the 3D map", () => withPage(undefined, async (page) => {
    await page.waitFor("the map canvas", () => document.querySelector("#office canvas") !== null);
    const colors = await countMapColors(page);
    assert.ok(colors >= MIN_MAP_COLORS, `the map has only ${colors} colours`);
  }));

  test("no name of the map shows at the corner before having its place", () => withPage(undefined, async (page) => {
    await page.waitFor("the names in place", () => document.querySelector(".name-tag:not([hidden])")?.style.left && document.querySelector(".area-label:not([hidden])")?.style.left);
    assert.deepEqual(await page.evaluate(() => window.namesWithoutPlace), []);
  }, { beforeLoad: noteNamesWithoutPlace }));

  test("opens an agent's sheet and closes it with Esc", () => withPage(undefined, async (page) => {
    await page.click(FIRST_AGENT);
    const title = await waitForSheet(page);
    const agentText = await page.evaluate((selector) => document.querySelector(selector).textContent, FIRST_AGENT);
    assert.ok(agentText.includes(title), `the sheet shows "${title}", the button says "${agentText}"`);
    await page.press("Escape");
    await waitUntilHidden(page, DRAWER);
  }));

  test("a room of the list opens its island's sheet and becomes the current one", () => withPage(undefined, async (page) => {
    await page.click('[data-dock-tab="rooms"]');
    const name = await page.evaluate((selector) => document.querySelector(`${selector} .hq-room-name`).textContent, FIRST_ISLAND);
    await page.click(FIRST_ISLAND);
    assert.ok((await waitForSheet(page)).includes(name));
    await page.waitFor("the room to be the current one", (selector) => document.querySelector(selector).getAttribute("aria-current") === "true", FIRST_ISLAND);
    await page.press("Escape");
    await page.click('[data-camera="whole"]');
    await page.waitFor("the whole Sede to be the current one", () => document.querySelector('[data-frame="whole"]').getAttribute("aria-current") === "true");
  }));

  test("the search opens an agent and follows it, and F stops following", () => withPage(undefined, async (page) => {
    const name = await page.evaluate((selector) => document.querySelector(`${selector} .hq-agent-name`).textContent, FIRST_AGENT);
    await page.click("[data-open-search]");
    await waitUntilOpen(page, '[data-slot="search"]');
    await page.write(name);
    await page.press("Enter");
    assert.equal(await waitForSheet(page), name);
    await page.waitFor("the camera to follow", (selector) => !document.querySelector(selector).hidden, FOLLOWING);
    await page.press("f");
    await waitUntilHidden(page, FOLLOWING);
  }));

  test("P goes to the request that waits and ? shows the keys", () => withPage(undefined, async (page) => {
    await page.waitFor("a request", () => !document.querySelector('[data-slot="alert"]').hidden);
    await page.press("p");
    await page.waitFor("the focus on the request", () => document.activeElement === document.querySelector('[data-slot="alert"]'));
    await page.press("?");
    await waitUntilOpen(page, "#shortcuts");
  }));

  test("opens and closes every dialog", () => withPage(undefined, async (page) => {
    for (const { dialog, opener, closer } of DIALOGS) {
      await page.click(opener);
      await waitUntilOpen(page, dialog);
      if (closer) await page.click(closer);
      else await page.press("Escape");
      await waitUntilClosed(page, dialog);
    }
  }));

  test("a new session can go on with a closed conversation of the folder, and an open one leads to its agent", () => withPage(undefined, async (page) => {
    const recent = `${NEW_SESSION} [data-recent-sessions]`;
    const submitText = () => page.evaluate((selector) => document.querySelector(`${selector} [type="submit"]`).textContent, NEW_SESSION);
    await page.click('[data-dock-tab="rooms"]');
    await page.click(ISLAND_WITH_SESSIONS);
    await waitForSheet(page);
    await page.click(`${DRAWER} [data-new-session-here]`);
    await waitUntilOpen(page, NEW_SESSION);
    await page.waitFor("the recent conversations", (selector) => document.querySelectorAll(`${selector} input`).length > 1, recent);
    assert.equal(await submitText(), "Abrir sessão");
    await page.click(`${recent} .recent-session:last-child input`);
    assert.equal(await submitText(), "Continuar conversa");
    await page.click(`${recent} [data-see-agent]`);
    await waitUntilClosed(page, NEW_SESSION);
    await page.waitFor("the agent's sheet", (selector) => document.querySelector(`${selector} [role="tablist"]`), DRAWER);
  }));

  test("a new request calls whoever is in another tab, and a click on the notice opens the agent", () => withPage(undefined, async (page) => {
    await page.waitFor("the count in the title", () => /^\(\d+\) /.test(document.title));
    await page.waitFor("a request", (selector) => !document.querySelector(selector).hidden, ALERT);
    assert.deepEqual(await page.evaluate(() => window.shownNotices.length), 0);
    await page.click(`${ALERT} [data-decide="deny"]`);
    const { title, body } = await page.waitFor("the notice", () => {
      const notice = window.shownNotices.find(({ tag }) => tag.startsWith("needs-you:"));
      return notice && { title: notice.title, body: notice.body };
    });
    assert.match(title, /precisa de você$/);
    assert.ok(body.length > 0);
    await page.evaluate(() => window.shownNotices.find(({ tag }) => tag.startsWith("needs-you:")).dispatchEvent(new Event("click")));
    assert.ok(title.startsWith(await waitForSheet(page)));
  }, { beforeLoad: standInAnotherTab }));

  test("coming back after an hour shows who waits and who failed, and the card leaves with a click", () => withPage(undefined, async (page) => {
    const groups = await page.waitFor("the summary", () => {
      const shown = [...document.querySelectorAll("[data-away]")].map(({ dataset }) => dataset.away);
      return shown.length > 0 && shown;
    });
    assert.deepEqual(groups, ["waiting", "failed", "finished"]);
    const name = await page.evaluate(() => document.querySelector('[data-away="failed"] [data-agent] b').textContent);
    await page.click('[data-away="failed"] [data-agent]');
    assert.equal(await waitForSheet(page), name);
    await page.press("Escape");
    await waitUntilHidden(page, DRAWER);
    await page.click("[data-away-close]");
    await waitUntilHidden(page, AWAY);
  }, { beforeLoad: lookAnHourAgo }));

  test("the summary fits a phone", () => withPage(PHONE, async (page) => {
    await page.waitFor("the summary", (selector) => !document.querySelector(selector).hidden, AWAY);
    assert.deepEqual(await findOverflow(page), []);
  }, { beforeLoad: lookAnHourAgo }));

  test("the Mudanças tab opens a file on its diff, and warns about who is in the same file", () => withPage(undefined, async (page) => {
    await page.click(SHARED_FILE_AGENT);
    await waitForSheet(page);
    await page.click('[data-work-tab="changes"]');
    await page.waitFor("the files", () => document.querySelectorAll("[data-change-file]").length === 2);
    await page.click("[data-change-file] > summary");
    const file = await page.waitFor("the lines", () => {
      const opened = document.querySelector("[data-change-file][open]");
      return opened && { warning: opened.querySelector(".change-conflict")?.textContent ?? "", added: opened.querySelector(".diff-line.add .diff-number")?.textContent ?? "" };
    });
    assert.match(file.warning, /também mudou este arquivo/);
    assert.equal(file.added, "53");
  }));

  async function assertInEnglish(page, where) {
    const texts = await readTexts(page);
    const left = texts.filter((text) => PORTUGUESE_WORDS.test(text.replace(SHARED_WORDS, "")));
    assert.deepEqual(left, [], where);
  }

  test("speaks English on every screen, and goes back to Portuguese with a click", () => withPage(undefined, async (page) => {
    assert.equal(await page.evaluate(() => document.documentElement.lang), "en");
    await assertInEnglish(page, "the map screen");
    for (const { name, dialog, opener, closer } of DIALOGS) {
      await page.click(opener);
      await waitUntilOpen(page, dialog);
      await assertInEnglish(page, `the ${name} dialog`);
      if (closer) await page.click(closer);
      else await page.press("Escape");
      await waitUntilClosed(page, dialog);
    }
    for (const agent of [FIRST_AGENT, SHARED_FILE_AGENT]) {
      await page.click(agent);
      await waitForSheet(page);
      for (const tab of WORK_TABS) {
        await page.click(`[data-work-tab="${tab}"]`);
        await assertInEnglish(page, `the ${tab} tab of ${agent}`);
      }
      await page.press("Escape");
      await waitUntilHidden(page, DRAWER);
    }
    await page.click('[data-dock-tab="rooms"]');
    await page.click(FIRST_ISLAND);
    await waitForSheet(page);
    await assertInEnglish(page, "an island's sheet");
    await page.press("Escape");
    await page.click(".hq-camera [data-switch-language]");
    await page.waitFor("the page in Portuguese", () => document.documentElement.lang === "pt-BR" && document.querySelector("[data-open-search]"));
  }, { language: ENGLISH }));

  for (const language of [PORTUGUESE, ENGLISH]) test(`with wider letters no panel covers another, in ${language}`, () => withPage(undefined, async (page) => {
    for (const [first, second] of NEIGHBOUR_PANELS) {
      await page.waitFor(`${first} and ${second} to stand apart`, areApart, first, second);
    }
    await page.click("[data-open-memory]");
    await waitUntilOpen(page, "#memory");
  }, { beforeLoad: useWiderLetters, language }));

  for (const language of [PORTUGUESE, ENGLISH]) test(`fits a phone without going over the sides, in ${language}`, () => withPage(PHONE, async (page) => {
    assert.deepEqual(await findOverflow(page), [], "the map screen");
    await page.click("[data-sheet-toggle]");
    for (const tab of PHONE_TABS) {
      await page.click(`[data-tab="${tab}"]`);
      assert.deepEqual(await findOverflow(page), [], `the ${tab} tab`);
    }
    await page.click('[data-tab="accounts"]');
    for (const { name, dialog, opener, closer } of PHONE_DIALOGS) {
      await page.click(opener);
      await waitUntilOpen(page, dialog);
      assert.deepEqual(await findOverflow(page), [], `the ${name} dialog`);
      await page.click(closer);
      await waitUntilClosed(page, dialog);
    }
    await page.click('[data-tab="agents"]');
    await page.click(FIRST_AGENT);
    await waitForSheet(page);
    assert.deepEqual(await findOverflow(page), [], "the agent's sheet");
    await page.click(`${DRAWER} [data-close]`);
    await page.click("[data-sheet-toggle]");
    await page.click(SHARED_FILE_AGENT);
    await waitForSheet(page);
    await page.click('[data-work-tab="changes"]');
    await page.waitFor("the files", () => document.querySelector("[data-change-file]") !== null);
    await page.click("[data-change-file] > summary");
    assert.deepEqual(await findOverflow(page), [], "the changes of an agent");
  }, { language }));
});
