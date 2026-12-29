const LOAD = { loading: "loading", failed: "failed", ready: "ready" };
const NOTHING_LOADED = Object.freeze({ agentKey: null, stamp: null, files: null, loading: LOAD.loading });
const FILE = "[data-change-file]";

const stampOf = ({ changes }) => (changes ? [changes.files, changes.added, changes.removed].join(":") : "");

/**
 * The files an agent changed, fetched when their tab opens and again when the stream says there is more. What is on the
 * screen stays until the new list arrives, and a file left open stays open.
 */
export function createChangesTab({ elementOf, control, view }) {
  let loaded = NOTHING_LOADED;
  let shownAgent = null;
  let drawn = { element: null, html: null };

  function draw() {
    const element = elementOf();
    const html = view.changes(shownAgent, loaded);
    if (!element || (drawn.element === element && drawn.html === html)) return;
    const isSameSheet = drawn.element === element;
    const openPaths = new Set(isSameSheet ? [...element.querySelectorAll(`${FILE}[open]`)].map((file) => file.dataset.changeFile) : []);
    const focusedPath = element.contains(document.activeElement) ? document.activeElement.closest(FILE)?.dataset.changeFile : undefined;
    drawn = { element, html };
    element.innerHTML = html;
    for (const file of element.querySelectorAll(FILE)) {
      file.open = openPaths.has(file.dataset.changeFile);
      if (file.dataset.changeFile === focusedPath) file.querySelector("summary").focus();
    }
  }

  async function refresh(agent) {
    const stamp = stampOf(agent);
    const isSameAgent = loaded.agentKey === agent.key;
    if (isSameAgent && loaded.stamp === stamp && loaded.loading !== LOAD.failed) return;
    const asked = { agentKey: agent.key, stamp, files: isSameAgent ? loaded.files : null, loading: LOAD.loading };
    loaded = asked;
    const files = await control.loadChanges(agent).catch(() => null);
    if (loaded !== asked) return;
    loaded = files ? { ...asked, files, loading: LOAD.ready } : { ...asked, loading: LOAD.failed };
    if (shownAgent?.key === asked.agentKey) draw();
  }

  function show(agent) {
    shownAgent = agent;
    refresh(agent);
    draw();
  }

  return { show, hide: () => { shownAgent = null; } };
}
