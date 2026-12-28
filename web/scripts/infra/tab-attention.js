const LOOKING_LOCK = "orquestra-office.looking";
const NOTICE_LOCK = "orquestra-office.notice";
const NOTICE_HOLD_MS = 5_000;

const isLooking = () => document.visibilityState === "visible" && document.hasFocus();

/**
 * Knows whether the person is looking at the office in this tab or in another one, and lets a single tab give each notice.
 * The tabs agree through the browser's locks, which exist only on https and localhost: elsewhere each tab is on its own.
 */
export function createTabAttention() {
  const locks = navigator.locks ?? null;
  let stopLooking = null;

  function refresh() {
    if (!isLooking()) {
      stopLooking?.();
      stopLooking = null;
      return;
    }
    if (stopLooking) return;
    const looked = new Promise((resolve) => { stopLooking = resolve; });
    locks?.request(LOOKING_LOCK, { mode: "shared" }, () => looked);
  }

  async function isAway() {
    if (isLooking()) return false;
    const { held } = await (locks?.query() ?? { held: [] });
    return !held.some(({ name }) => name === LOOKING_LOCK);
  }

  function claim(tag) {
    if (!locks) return Promise.resolve(true);
    return new Promise((resolve) => {
      locks.request(`${NOTICE_LOCK}.${tag}`, { ifAvailable: true }, (lock) => {
        resolve(lock !== null);
        return lock && new Promise((release) => { setTimeout(release, NOTICE_HOLD_MS); });
      });
    });
  }

  for (const change of ["focus", "blur"]) window.addEventListener(change, refresh);
  document.addEventListener("visibilitychange", refresh);
  refresh();

  return { isAway, claim };
}
