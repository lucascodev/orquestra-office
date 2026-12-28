import { besideTag } from "../domain/camera/beside-tag.js";
import { renderAgentPeek } from "../view/hud/agent-peek-view.js";

const SHOW_DELAY_MS = 220;
const REFRESH_MS = 1_000;
const ESCAPE = "Escape";

// The card beside the tag of the agent under the mouse. It waits a moment, so crossing the map with the mouse opens nothing,
// and says nothing to screen readers: it repeats the sheet, which the search opens without a mouse.
export function createAgentPeek({ element, factsOf, tagOf, openAgentKey }) {
  let pointedKey = null;
  let isShown = false;
  let delay = 0;
  let refreshing = 0;
  let html = "";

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

  function render() {
    const facts = pointedKey === openAgentKey() ? null : factsOf(pointedKey);
    if (!facts) {
      hide();
      return;
    }
    const next = renderAgentPeek(facts.agent, facts);
    if (next !== html) {
      html = next;
      element.innerHTML = next;
    }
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
      place();
      return;
    }
    hide();
    pointedKey = agentKey;
    if (agentKey) delay = setTimeout(show, SHOW_DELAY_MS);
  }

  document.addEventListener("keydown", (event) => {
    if (event.key === ESCAPE) hide();
  });

  return { point, hide, pointedKey: () => pointedKey };
}
