// The history of an agent as the page reads it. When the office has none, as after a restart, it is read again once from
// the agent's transcript and kept, so the sheet shows what the agent did instead of an empty terminal.
export function createAgentHistory({ history, findAgent, readTranscript, entriesFromTranscript }) {
  return function historyOf(agentKey) {
    const kept = history.of(agentKey);
    if (kept.length > 0) return kept;
    const transcriptPath = findAgent(agentKey)?.transcriptPath;
    if (!transcriptPath) return kept;
    for (const entry of entriesFromTranscript(readTranscript(transcriptPath))) history.add(agentKey, entry);
    return history.of(agentKey);
  };
}
