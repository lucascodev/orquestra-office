import { noticeText, titleWithCount } from "../domain/notices/notice-text.js";
import { observeOffice, peopleWaiting } from "../domain/notices/office-notices.js";
import { playChime } from "../infra/chime.js";
import { showNotification } from "../infra/system-notifications.js";
import { createTabAttention } from "../infra/tab-attention.js";

const CHIME_TAG = "chime";

/** Calls the person when the office is not in front of them: the count in the title always, a notification and a sound if on. */
export function createPageNotices({ settings, clockNow, onOpenAgent }) {
  const pageTitle = document.title;
  const attention = createTabAttention();
  let memory = null;

  async function give(notice) {
    if (settings.isSystemOn() && await attention.claim(notice.tag)) {
      showNotification({ ...noticeText(notice), tag: notice.tag }, () => onOpenAgent(notice.agentKey));
    }
  }

  // Several notices at once, or one per open tab, ring only once.
  async function ring() {
    if (settings.isSoundOn() && await attention.claim(CHIME_TAG)) await playChime();
  }

  async function call(notices) {
    if (notices.length === 0 || !await attention.isAway()) return;
    await Promise.all([...notices.map(give), ring()]);
  }

  function update(state) {
    document.title = titleWithCount(pageTitle, peopleWaiting(state));
    const seen = observeOffice(memory, state, clockNow());
    memory = seen.memory;
    call(seen.notices.filter(({ kind }) => settings.isWanted(kind)));
  }

  return { update };
}
