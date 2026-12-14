const NO_SECURITY_NOTICE = Object.freeze({ legacyHooksSeenAt: null, isSecretMissing: false });
const NO_INBOX = Object.freeze({ keys: () => [] });

export function createPublicOfficeView({ store, decisions, outbox, security = () => NO_SECURITY_NOTICE, inboxPresence = NO_INBOX, now = Date.now }) {
  return function publicOfficeView() {
    // meters are the raw usage counters of each session; only the daily totals they feed are shown.
    const { meters, ...office } = store.snapshot();
    // generatedAt lets the page measure times stamped by this clock, such as how long tests have been running, even when
    // the container's clock and the browser's disagree.
    // inbox lists the sessions that run the office's mod: messages reach them mid-turn and slash commands run there.
    return { ...office, pending: decisions.list(), outbox: outbox.counts(), inbox: inboxPresence.keys(), security: security(), generatedAt: now() };
  };
}
