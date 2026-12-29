import { sessionIdOfKey, mainAgentKey } from "../../office/domain/agent-key.js";

const SESSION_LIMIT = 100;
const FILES_PER_SESSION = 200;
const CHANGES_PER_FILE = 40;
const LINES_PER_SESSION = 8_000;
const KEY_SEPARATOR = ":";

const lineCountOf = ({ hunks }) => hunks.reduce((total, { lines }) => total + lines.length, 0);
const byTime = (a, b) => a.at - b.at;
const mainKeyOf = (agentKey) => mainAgentKey(agentKey.split(KEY_SEPARATOR)[0], sessionIdOfKey(agentKey));

// Past the limit the oldest changes lose their lines, never their counts.
function withinLineLimit(changes) {
  let room = LINES_PER_SESSION;
  return changes.toSorted(byTime).toReversed().map((change) => {
    room -= lineCountOf(change);
    return room >= 0 ? change : { ...change, hunks: [], isClipped: true };
  }).toReversed();
}

function withinFileLimits(changes) {
  const files = Map.groupBy(changes, ({ fileKey }) => fileKey);
  const newestFiles = [...files.values()].toSorted((a, b) => b.at(-1).at - a.at(-1).at).slice(0, FILES_PER_SESSION);
  return newestFiles.flatMap((ofFile) => ofFile.slice(-CHANGES_PER_FILE));
}

/** What each session changed in its files, its subagents included. In memory only: the lines are the person's code. */
export function createChangeBook() {
  const bySession = new Map();
  const listeners = new Set();
  const emit = () => listeners.forEach((listener) => listener());

  // The same call may come twice, from its hook and from the transcript read back after a restart.
  function record(agentKey, changes) {
    const sessionKey = mainKeyOf(agentKey);
    const kept = bySession.get(sessionKey) ?? [];
    const known = new Set(kept.map(({ id }) => id));
    const news = changes.filter(({ id }) => id === null || !known.has(id)).map((change) => ({ ...change, agentKey }));
    if (news.length === 0) return;
    bySession.delete(sessionKey);
    bySession.set(sessionKey, withinLineLimit(withinFileLimits([...kept, ...news].toSorted(byTime))));
    if (bySession.size > SESSION_LIMIT) bySession.delete(bySession.keys().next().value);
    emit();
  }

  function changesOf(agentKey) {
    const sessionKey = mainKeyOf(agentKey);
    const changes = bySession.get(sessionKey) ?? [];
    return agentKey === sessionKey ? changes : changes.filter((change) => change.agentKey === agentKey);
  }

  function forgetUnless(isKnown) {
    for (const sessionKey of bySession.keys()) if (!isKnown(sessionKey)) bySession.delete(sessionKey);
  }

  return {
    record, changesOf, forgetUnless,
    sessions: () => [...bySession.keys()],
    onChange: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
