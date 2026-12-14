// The mod asks every 2 s; a session not heard from for a few periods has closed or lost the mod.
const PRESENT_FOR_MS = 8_000;

/** Which sessions run the office's mod, so their messages arrive mid-turn and slash commands can be sent to them. */
export function createInboxPresence({ now = Date.now } = {}) {
  const lastSeen = new Map();
  const listeners = new Set();
  const emit = () => listeners.forEach((listener) => listener());

  const isPresent = (agentKey) => lastSeen.has(agentKey) && now() - lastSeen.get(agentKey) < PRESENT_FOR_MS;

  function see(agentKey) {
    const wasPresent = isPresent(agentKey);
    lastSeen.set(agentKey, now());
    if (!wasPresent) emit();
  }

  function sweep() {
    const stale = [...lastSeen.keys()].filter((agentKey) => !isPresent(agentKey));
    stale.forEach((agentKey) => lastSeen.delete(agentKey));
    if (stale.length) emit();
  }

  return {
    see,
    sweep,
    isPresent,
    keys: () => [...lastSeen.keys()].filter(isPresent),
    onChange: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
