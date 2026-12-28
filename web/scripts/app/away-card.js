import { AWAY_TEXT } from "../data/text/pt-br/away.js";
import { awaySummary, MIN_AWAY_MS } from "../domain/away/away-summary.js";
import { readPreference, writePreference } from "../infra/local-preferences.js";
import { isLooking, onLookingChange } from "../infra/page-looking.js";
import { renderAway } from "../view/hud/away-view.js";
import { createHtmlWriter, keepingFocus } from "./redraw.js";

const LAST_SEEN_PREFIX = "office.lastSeen.";
const LOOK_MS = 30_000;
// The example office keeps its own last visit, so looking at it does not count as looking at the real one.
const MODES = new Set(["live", "demo"]);

/**
 * Sums up what happened when the person comes back after ten minutes or more, on this browser. A computer that slept with
 * the page in front counts too: the last look is then old, even though nobody left the tab.
 */
export function createAwayCard({ element, control, stateNow, clockNow, announce, onOpenAgent, onClose }) {
  const setHtml = createHtmlWriter();
  let away = null;

  function render() {
    const summary = away && awaySummary(away, stateNow());
    element.hidden = !summary;
    if (summary) keepingFocus(element, () => setHtml(element, renderAway(summary)));
  }

  async function sumUp(since, now) {
    const entries = await control.loadJournal(since).catch(() => null);
    if (!entries) return;
    away = { entries, since, now };
    render();
    if (!element.hidden) announce(AWAY_TEXT.title);
  }

  function look() {
    const { mode } = stateNow();
    if (!MODES.has(mode) || !isLooking()) return;
    const key = `${LAST_SEEN_PREFIX}${mode}`;
    const now = clockNow();
    const lastSeen = Number(readPreference(key)) || now;
    writePreference(key, String(now));
    if (now - lastSeen >= MIN_AWAY_MS) sumUp(lastSeen, now);
  }

  element.addEventListener("click", (event) => {
    const line = event.target.closest("[data-agent]");
    if (line) return onOpenAgent(line.dataset.agent, line);
    if (!event.target.closest("[data-away-close]")) return undefined;
    away = null;
    render();
    return onClose();
  });

  onLookingChange(look);
  setInterval(look, LOOK_MS);

  let wasSeen = false;
  function update() {
    if (!wasSeen && MODES.has(stateNow().mode)) {
      wasSeen = true;
      look();
    }
    if (away) render();
  }

  return { update };
}
