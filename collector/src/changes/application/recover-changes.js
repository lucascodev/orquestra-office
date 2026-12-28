const NO_ROOT = () => null;

/** Reads back, once for each agent older than this run of the office, what it changed before the office restarted. */
export function createRecoverChanges({ book, findAgent, readTranscript, changesFromTranscript, projectRootOf = NO_ROOT, startedAt = Date.now() }) {
  const recovered = new Set();

  return function recoverChanges(agentKey) {
    if (recovered.has(agentKey)) return;
    const agent = findAgent(agentKey);
    if (!agent?.transcriptPath || !(agent.startedAt < startedAt)) return;
    recovered.add(agentKey);
    book.record(agentKey, changesFromTranscript(readTranscript(agent.transcriptPath), { root: projectRootOf(agentKey) }));
  };
}
