const CHECK_MS = 120;
const MOUSE = "mouse";
const TAG = ".name-tag[data-agent-tag]";

// Who is under the mouse, asked again from time to time instead of only when it moves: people walk away from a mouse that
// stands still. While a button is down the map is being dragged, and nobody is.
export function watchHover({ stage, agentAt }) {
  let pointer = null;
  let hoveredKey = null;
  let lastCheck = 0;

  function note(event) {
    if (event.pointerType !== MOUSE) return;
    pointer = event.buttons === 0 ? { x: event.clientX, y: event.clientY } : null;
  }

  stage.addEventListener("pointermove", note);
  stage.addEventListener("pointerdown", () => { pointer = null; });
  stage.addEventListener("pointerup", note);
  stage.addEventListener("pointerleave", () => { pointer = null; });

  function keyUnderPointer() {
    if (!pointer) return null;
    const under = document.elementFromPoint(pointer.x, pointer.y);
    if (!under || !stage.contains(under)) return null;
    const tag = under.closest(TAG);
    if (tag) return tag.dataset.agentTag;
    const rect = stage.getBoundingClientRect();
    return agentAt({ x: pointer.x - rect.left, y: pointer.y - rect.top });
  }

  return function hoveredAt(now) {
    if (pointer && now - lastCheck < CHECK_MS) return hoveredKey;
    lastCheck = now;
    hoveredKey = keyUnderPointer();
    return hoveredKey;
  };
}
