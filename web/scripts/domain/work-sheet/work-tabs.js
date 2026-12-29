import { checklistProgress } from "./checklist-progress.js";
import { conflictsOf } from "../office/agent-changes.js";
import { hasFailedLastRun } from "./test-fields.js";

export const FIRST_TAB = "now";
const TAB_ORDER = [FIRST_TAB, "todos", "plan", "tests", "changes"];
const TESTS_TAB = "tests";
const TODOS_TAB = "todos";
const CHANGES_TAB = "changes";
// Codex only reports the end of a turn, so it never has a list, a plan or tests; only Claude Code sessions get the tabs.
const SOURCE_WITH_WORK = "claude";

export const hasWorkTabs = (agent) => agent?.source === SOURCE_WITH_WORK;

export const shownTabOf = (agent, wanted) => (hasWorkTabs(agent) && TAB_ORDER.includes(wanted) ? wanted : FIRST_TAB);

const HAS_NEWS = {
  [TESTS_TAB]: (agent) => hasFailedLastRun(agent.tests),
  [CHANGES_TAB]: (agent) => conflictsOf(agent).length > 0,
};

// The tabs of the agent's sheet: the list's progress on Tarefas, how many files on Mudanças, and a mark on a tab that is not
// open while the last round failed or another session is in the same file. An agent without tabs gets none.
export function workTabs(agent, wanted) {
  if (!hasWorkTabs(agent)) return [];
  const selected = shownTabOf(agent, wanted);
  const progress = checklistProgress(agent.checklist);
  return TAB_ORDER.map((id) => ({
    id,
    isSelected: id === selected,
    progress: id === TODOS_TAB && progress ? { done: progress.done, total: progress.total } : null,
    count: id === CHANGES_TAB ? agent.changes?.files || null : null,
    hasAlert: id !== selected && Boolean(HAS_NEWS[id]?.(agent)),
  }));
}
