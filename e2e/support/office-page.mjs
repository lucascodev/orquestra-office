export const PHONE = Object.freeze({ width: 390, height: 844, isPhone: true });

export const PORTUGUESE = "pt-br";
export const ENGLISH = "en";

// The language goes in the address, since the browser of each machine has its own.
const demoPath = (language) => `/?modo=demo&idioma=${language}`;

/** The office in demo mode, once the agents are listed. */
export async function openDemoOffice({ browser, office, viewport, beforeLoad, language = PORTUGUESE }) {
  const page = await browser.open({ url: `${office.url}${demoPath(language)}`, viewport, beforeLoad });
  await page.waitFor("the demo agents", () => document.querySelector('[data-slot="agents"] [data-agent]') !== null);
  return page;
}

export const waitUntilOpen = (page, dialog) =>
  page.waitFor(`${dialog} to open`, (selector) => document.querySelector(selector).open, dialog);
export const waitUntilClosed = (page, dialog) =>
  page.waitFor(`${dialog} to close`, (selector) => !document.querySelector(selector).open, dialog);

export const waitUntilHidden = (page, selector) =>
  page.waitFor(`${selector} to leave`, (hidden) => document.querySelector(hidden).hidden, selector);
/** The title of the open sheet, of an agent or of an island. */
export const waitForSheet = (page) =>
  page.waitFor("the sheet", () => document.querySelector('[data-slot="sheet"]:not([hidden]) #sheet-title')?.textContent.trim());

/** Everything the page says in its own language, on screen or to a screen reader, open or closed. */
export function readTexts(page) {
  return page.evaluate(() => {
    const SPOKEN = ["aria-label", "title", "placeholder", "alt", "aria-description"];
    const texts = [document.title];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      const element = node.nodeType === Node.TEXT_NODE ? node.parentElement : node;
      if (element.closest("body [lang]")) continue;
      if (element !== node) texts.push(node.data);
      else texts.push(...SPOKEN.map((name) => node.getAttribute(name) ?? ""));
    }
    return [...new Set(texts.map((text) => text.trim()).filter(Boolean))];
  });
}

/** Runs in the page: whether two panels do not touch each other. */
export function areApart(first, second) {
  const [a, b] = [first, second].map((selector) => document.querySelector(selector).getBoundingClientRect());
  return a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top;
}

/** How many different colours the map has, without the panels over it. A map that was not drawn has one or two. */
export async function countMapColors(page) {
  await page.evaluate(() => { document.querySelector(".hq-hud").style.visibility = "hidden"; });
  const image = await page.screenshot();
  await page.evaluate(() => { document.querySelector(".hq-hud").style.visibility = ""; });
  return page.evaluate(async (data) => {
    const picture = new Image();
    picture.src = `data:image/png;base64,${data}`;
    await picture.decode();
    const canvas = new OffscreenCanvas(picture.width, picture.height);
    const context = canvas.getContext("2d");
    context.drawImage(picture, 0, 0);
    const { data: pixels } = context.getImageData(0, 0, picture.width, picture.height);
    return new Set(new Uint32Array(pixels.buffer)).size;
  }, image);
}

/** What sticks out of the sides of the screen, or of the open dialog when there is one. */
export function findOverflow(page) {
  return page.evaluate(() => {
    const TOLERANCE_PX = 1;
    const root = document.querySelector("dialog[open]") ?? document.querySelector(".hq-hud");
    const isShown = (element) => element.checkVisibility({ visibilityProperty: true }) && !element.closest(".sr-only");
    const nameOf = (element) => `${element.tagName.toLowerCase()}.${[...element.classList].join(".")}`;
    // Inside something that scrolls or clips sideways, being wider is not a problem of the screen.
    function isClipped(element) {
      for (let parent = element.parentElement; parent && parent !== root; parent = parent.parentElement) {
        if (getComputedStyle(parent).overflowX !== "visible") return true;
      }
      return false;
    }
    const sticksOut = [root, ...root.querySelectorAll("*")].filter((element) => {
      const { left, right, width } = element.getBoundingClientRect();
      const isOutside = width > 0 && (left < -TOLERANCE_PX || right > window.innerWidth + TOLERANCE_PX);
      return isOutside && isShown(element) && !isClipped(element);
    });
    const isPageWide = document.documentElement.scrollWidth > window.innerWidth + TOLERANCE_PX;
    const isRootWide = root.scrollWidth > root.clientWidth + TOLERANCE_PX;
    return [...(isPageWide ? ["page"] : []), ...(isRootWide ? [`${nameOf(root)} scrolls`] : []), ...sticksOut.map(nameOf)];
  });
}
