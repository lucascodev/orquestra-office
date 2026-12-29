const FOCUS_KEYS = ["project", "area", "frame", "agent"];

function focusSelectorOf(element) {
  const key = FOCUS_KEYS.find((name) => element.dataset[name] !== undefined);
  return key ? `[data-${key}="${CSS.escape(element.dataset[key])}"]` : null;
}

/** Writes the HTML of a panel only when it changed. */
export function createHtmlWriter() {
  const written = new WeakMap();
  return (element, html) => {
    if (written.get(element) === html) return;
    written.set(element, html);
    element.innerHTML = html;
  };
}

/** Redraws a list and gives the focus back to the same item, now another element. */
export function keepingFocus(container, update) {
  const focused = container.contains(document.activeElement) ? document.activeElement : null;
  const selector = focused ? focusSelectorOf(focused) : null;
  update();
  if (selector && !focused.isConnected) container.querySelector(selector)?.focus();
}

/**
 * Redrawing a list between press and release would swap the button under the pointer and swallow the click, so the redraw
 * waits for the release.
 */
export function createPressGuard(lists) {
  let isPressing = false;
  const deferred = new Set();

  function release() {
    isPressing = false;
    const renders = [...deferred];
    deferred.clear();
    renders.forEach((render) => setTimeout(render));
  }

  for (const list of lists) list.addEventListener("pointerdown", () => { isPressing = true; });
  window.addEventListener("pointerup", release);
  window.addEventListener("pointercancel", release);

  return function whenReleased(render) {
    const guarded = () => (isPressing ? deferred.add(guarded) : render());
    return guarded;
  };
}
