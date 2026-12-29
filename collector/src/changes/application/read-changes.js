import { filesOf, totalsOf } from "../domain/file-changes.js";
import { conflictsBySession } from "../domain/file-conflicts.js";

/** What the page reads: the counts of every agent on each frame, and one agent's files with their lines when asked. */
export function createReadChanges({ book, findAgent, recoverChanges, now = Date.now }) {
  const isKnown = (agentKey) => findAgent(agentKey) !== null;
  const isOpen = (agentKey) => findAgent(agentKey)?.endedAt === null;

  function summaries() {
    book.forgetUnless(isKnown);
    const sessions = book.sessions().map((sessionKey) => ({ sessionKey, changes: book.changesOf(sessionKey) }));
    const conflicts = conflictsBySession(sessions.filter(({ sessionKey }) => isOpen(sessionKey)), now());
    return Object.fromEntries(sessions.flatMap(({ sessionKey, changes }) => {
      const helpers = [...Map.groupBy(changes, ({ agentKey }) => agentKey)].filter(([agentKey]) => agentKey !== sessionKey && isKnown(agentKey));
      return [[sessionKey, changes], ...helpers].map(([agentKey, made]) => [agentKey, { ...totalsOf(made), conflicts: agentKey === sessionKey ? conflicts.get(sessionKey) ?? [] : [] }]);
    }));
  }

  function filesOfAgent(agentKey) {
    if (!isKnown(agentKey)) return [];
    recoverChanges(agentKey);
    return filesOf(book.changesOf(agentKey));
  }

  return { summaries, filesOf: filesOfAgent };
}
