const NO_SECURITY_NOTICE = Object.freeze({ legacyHooksSeenAt: null, isSecretMissing: false });
const NO_INBOX = Object.freeze({ keys: () => [] });
const NO_MEMORY = Object.freeze({ counts: () => ({}), version: () => 0 });
const NO_LIBRARY = Object.freeze({ counts: () => ({}) });

export function createPublicOfficeView({ store, decisions, outbox, security = () => NO_SECURITY_NOTICE, inboxPresence = NO_INBOX, memory = NO_MEMORY, library = NO_LIBRARY, now = Date.now }) {
  return function publicOfficeView() {
    // meters are the raw usage counters of each session; only the daily totals they feed are shown.
    const { meters, ...office } = store.snapshot();
    // generatedAt lets the page measure times stamped by this clock, such as how long tests have been running, even when
    // the container's clock and the browser's disagree.
    // inbox lists the sessions that run the office's mod: messages reach them mid-turn and slash commands run there.
    // memory carries only how many notes each project has and a version that moves on every change, never the notes: the
    // memory screen reads them through its own route when it opens or the version moves.
    const memoryView = { counts: memory.counts(), version: memory.version() };
    return { ...office, pending: decisions.list(), outbox: outbox.counts(), inbox: inboxPresence.keys(), memory: memoryView, library: { counts: library.counts() }, security: security(), generatedAt: now() };
  };
}
