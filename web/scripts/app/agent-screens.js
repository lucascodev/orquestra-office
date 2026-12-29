import { agentDesktop } from "../domain/desktop/agent-desktop.js";

const RELOAD_MS = 1_500;
const LOADS_AT_ONCE = 4;
const ENTRIES_KEPT = 40;

/**
 * What is on the computer of each agent. The history, which has the commands and the searches, is read only for the agents being
 * looked at up close; the others show what the state of the office already tells.
 */
export function createAgentScreens({ agentOf, loadHistory, onRead }) {
  const reads = new Map();
  const drawn = new Map();
  let loading = 0;

  const isBehind = (read, agent, now) => !read || (!read.isLoading && read.updatedAt !== agent.updatedAt && now - read.at >= RELOAD_MS);

  async function read(agent) {
    const before = reads.get(agent.key);
    const next = { at: Date.now(), updatedAt: agent.updatedAt, entries: before?.entries ?? null, isLoading: true };
    reads.set(agent.key, next);
    loading += 1;
    try {
      next.entries = (await loadHistory(agent)).slice(-ENTRIES_KEPT);
    } catch {
      // Out of reach for now: the screen keeps what it had, and the next look tries again.
      next.updatedAt = null;
    } finally {
      next.isLoading = false;
      loading -= 1;
      onRead();
    }
  }

  function look(agentKeys) {
    const now = Date.now();
    for (const key of agentKeys) {
      if (loading >= LOADS_AT_ONCE) return;
      const agent = agentOf(key)?.agent;
      if (agent && isBehind(reads.get(key), agent, now)) read(agent);
    }
  }

  // The same object while nothing changed, so whoever draws it knows when to start typing the new line.
  function desktopOf(agentKey) {
    const found = agentOf(agentKey);
    if (!found) {
      reads.delete(agentKey);
      drawn.delete(agentKey);
      return null;
    }
    const entries = reads.get(agentKey)?.entries ?? null;
    const last = drawn.get(agentKey);
    if (last?.agent === found.agent && last.entries === entries) return last.desktop;
    const desktop = agentDesktop(found.agent, { projectName: found.project.name, entries });
    const content = JSON.stringify(desktop);
    const kept = last?.content === content ? last.desktop : desktop;
    drawn.set(agentKey, { agent: found.agent, entries, content, desktop: kept });
    return kept;
  }

  return { look, desktopOf };
}
