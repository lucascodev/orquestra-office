import { besideTag } from "../domain/camera/beside-tag.js";
import { clockAt, localSecondsAt } from "../domain/shared/local-time.js";
import { renderAgentPeek } from "../view/hud/agent-peek-view.js";
import { DESKTOP_SIZE, paintDesktop } from "../view/office/desktop-painter.js";

const SHOW_DELAY_MS = 220;
const REFRESH_MS = 1_000;
const SCREEN_REFRESH_MS = 100;
const SCREEN_DETAIL = 1.5;
const SCREEN_ACCENT = "#6d5bd0";
const ESCAPE = "Escape";

// The card beside the tag of the agent under the mouse, with what is on its computer. It waits a moment, so crossing the map with
// the mouse opens nothing, and says nothing to screen readers: it repeats the sheet, which the search opens without a mouse.
export function createAgentPeek({ element, factsOf, tagOf, openAgentKey, screens }) {
  const isMotionReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const screen = document.createElement("canvas");
  screen.className = "hq-peek-screen";
  Object.assign(screen, { width: DESKTOP_SIZE.width * SCREEN_DETAIL, height: DESKTOP_SIZE.height * SCREEN_DETAIL });
  const facts = document.createElement("div");
  facts.className = "hq-peek-facts";
  element.replaceChildren(screen, facts);
  let pointedKey = null;
  let isShown = false;
  let delay = 0;
  let refreshing = 0;
  let html = "";
  let desktop = null;
  let changedAt = 0;
  let paintedAt = 0;

  function hide() {
    clearTimeout(delay);
    clearInterval(refreshing);
    isShown = false;
    element.hidden = true;
  }

  function place() {
    const tag = isShown ? tagOf(pointedKey) : null;
    if (!tag) return;
    const card = { width: element.offsetWidth, height: element.offsetHeight };
    const { left, top } = besideTag(tag.getBoundingClientRect(), card, { width: window.innerWidth, height: window.innerHeight });
    element.style.translate = `${Math.round(left)}px ${Math.round(top)}px`;
  }

  function paintScreen() {
    const now = performance.now();
    if (!isShown || now - paintedAt < SCREEN_REFRESH_MS) return;
    paintedAt = now;
    const next = screens.desktopOf(pointedKey);
    screen.hidden = !next;
    if (!next) return;
    if (next !== desktop) changedAt = now;
    desktop = next;
    const ctx = screen.getContext("2d");
    ctx.setTransform(SCREEN_DETAIL, 0, 0, SCREEN_DETAIL, 0, 0);
    paintDesktop(ctx, desktop, {
      clock: clockAt(localSecondsAt(Date.now())), accent: SCREEN_ACCENT,
      seconds: isMotionReduced ? null : now / 1000, sinceChange: (now - changedAt) / 1000,
    });
  }

  function render() {
    const known = pointedKey === openAgentKey() ? null : factsOf(pointedKey);
    if (!known) {
      hide();
      return;
    }
    const next = renderAgentPeek(known.agent, known);
    if (next !== html) {
      html = next;
      facts.innerHTML = next;
    }
    screens.look([pointedKey]);
    paintScreen();
    element.hidden = false;
    place();
  }

  function show() {
    isShown = true;
    refreshing = setInterval(render, REFRESH_MS);
    render();
  }

  // Called on every frame: the tag walks with its agent, and the card goes along.
  function point(agentKey) {
    if (agentKey === pointedKey) {
      paintScreen();
      place();
      return;
    }
    hide();
    pointedKey = agentKey;
    desktop = null;
    paintedAt = 0;
    if (agentKey) delay = setTimeout(show, SHOW_DELAY_MS);
  }

  document.addEventListener("keydown", (event) => {
    if (event.key === ESCAPE) hide();
  });

  return { point, hide, pointedKey: () => pointedKey };
}
