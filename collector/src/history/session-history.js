const ENTRY_LIMIT = 200;
const AGENT_LIMIT = 300;

// Kept in memory only: unlike the office state, these entries carry the text of prompts, commands and replies.
export function createSessionHistory() {
  const byAgent = new Map();

  const entriesOf = (agentKey) => byAgent.get(agentKey) ?? [];

  function keep(agentKey, entries) {
    byAgent.delete(agentKey);
    byAgent.set(agentKey, entries.slice(-ENTRY_LIMIT));
    if (byAgent.size > AGENT_LIMIT) byAgent.delete(byAgent.keys().next().value);
  }

  const add = (agentKey, entry) => keep(agentKey, [...entriesOf(agentKey), entry]);

  // What the agent wrote is read from its transcript at the next hook, which may come after later tools; it goes in at its
  // own time, after everything that happened before it.
  function addInOrder(agentKey, entry) {
    const entries = entriesOf(agentKey);
    // The same words read twice, once again after the history was rebuilt from the transcript, stay once.
    if (entries.some((other) => other.kind === entry.kind && other.at === entry.at && other.text === entry.text)) return;
    const after = entries.findLastIndex((other) => !(other.at > entry.at));
    keep(agentKey, entries.toSpliced(after + 1, 0, entry));
  }

  // What a subagent was asked to do opens its history, even when its first tools arrived before the coordinator's call ended.
  const prepend = (agentKey, entry) => keep(agentKey, [entry, ...entriesOf(agentKey)]);

  // What happened before the office kept anything, read back from the transcript; the latest entries win the limit.
  const prependAll = (agentKey, entries) => keep(agentKey, [...entries, ...entriesOf(agentKey)]);

  // The tool's result goes into the entry made when it started; false when that entry is gone or was never made.
  function settle(agentKey, toolUseId, outcome) {
    const entries = entriesOf(agentKey);
    const index = toolUseId ? entries.findLastIndex((entry) => entry.toolUseId === toolUseId) : -1;
    if (index === -1) return false;
    byAgent.set(agentKey, entries.with(index, { ...entries[index], ...outcome }));
    return true;
  }

  // The agent's last words come twice, from its transcript and as the reply that ends the turn; only the reply stays.
  function removeLastIf(agentKey, isRepeated) {
    const entries = entriesOf(agentKey);
    if (entries.length && isRepeated(entries.at(-1))) byAgent.set(agentKey, entries.slice(0, -1));
  }

  // Adds fields to the latest entry that matches, such as the images of the prompt they came with; false when none matches.
  function updateLast(agentKey, matches, fieldsOf) {
    const entries = entriesOf(agentKey);
    const index = entries.findLastIndex(matches);
    if (index === -1) return false;
    byAgent.set(agentKey, entries.with(index, { ...entries[index], ...fieldsOf(entries[index]) }));
    return true;
  }

  return { add, addInOrder, prepend, prependAll, settle, removeLastIf, updateLast, of: entriesOf };
}
