// The history of an agent as the page reads it. What the office missed, as before a restart, is read once from the agent's
// transcript: the entries older than the first one the office kept go in before it, so the sheet shows the whole session.
export function createAgentHistory({ history, findAgent, readTranscript, entriesFromTranscript, startedAt = Date.now() }) {
  const filled = new Set();

  return function historyOf(agentKey) {
    const kept = history.of(agentKey);
    if (filled.has(agentKey)) return kept;
    const agent = findAgent(agentKey);
    const isOlderThanTheOffice = Number.isFinite(agent?.startedAt) && agent.startedAt < startedAt;
    if (!agent?.transcriptPath || (kept.length > 0 && !isOlderThanTheOffice)) return kept;
    filled.add(agentKey);
    const firstKeptAt = kept[0]?.at ?? Infinity;
    const missed = entriesFromTranscript(readTranscript(agent.transcriptPath)).filter((entry) => entry.at < firstKeptAt);
    history.prependAll(agentKey, missed);
    return history.of(agentKey);
  };
}
