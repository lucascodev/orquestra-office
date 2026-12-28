import { compareNames } from "../text/list-order.js";
import { checklistProgress } from "../work-sheet/checklist-progress.js";
import { agentAccountLabel } from "./account-usage.js";
import { agentActionText } from "./agent-action-text.js";
import { statusOf } from "./agent-status.js";
import { STATUS_PRIORITY, statusGroupOf } from "./area-census.js";

const SUBAGENT = "subagent";
// A closed session or a subagent that handed in its task has left the office: the map no longer seats it, nor does the card.
const isPresent = (agent) => !agent.endedAt;
const LAST_RANK = STATUS_PRIORITY.length;

const rankOf = (status) => {
  const rank = STATUS_PRIORITY.indexOf(statusGroupOf(status));
  return rank < 0 ? LAST_RANK : rank;
};
const mostUrgentFirst = (a, b) => rankOf(a.status) - rankOf(b.status) || compareNames(a.name, b.name);

function memberOf(agent, accounts) {
  return {
    key: agent.key,
    name: agent.name,
    // The main session is the one the person opened; a subagent is known by what it was made for, such as test-runner.
    role: agent.kind === SUBAGENT ? agent.label || null : null,
    isSubagent: agent.kind === SUBAGENT,
    account: agentAccountLabel({ accounts, accountId: agent.accountId }),
    doing: agentActionText(agent),
    status: statusOf(agent),
    children: [],
  };
}

// Each subagent sits under the session that started it; one whose session is gone stands on its own.
function nested(agents, accounts) {
  const members = new Map(agents.map((agent) => [agent.key, memberOf(agent, accounts)]));
  const roots = [];
  for (const agent of agents) {
    const member = members.get(agent.key);
    const parent = agent.kind === SUBAGENT && agent.parentKey ? members.get(agent.parentKey) : null;
    if (parent && parent !== member) parent.children.push(member);
    else roots.push(member);
  }
  for (const member of members.values()) member.children.sort(mostUrgentFirst);
  return roots.sort(mostUrgentFirst);
}

function tasksOf(agents) {
  const progress = agents.map((agent) => checklistProgress(agent.checklist)).filter(Boolean);
  if (progress.length === 0) return null;
  return { done: progress.reduce((sum, item) => sum + item.done, 0), total: progress.reduce((sum, item) => sum + item.total, 0) };
}

/**
 * The agents card: every project with agents still at work, in the order the room list has them, each with its folder, how many agents
 * work there, the accounts they use, the tasks of their checklists added up, and its agents, the most urgent first, each
 * main session with its subagents under it.
 */
export function agentsRoster(projects, { order = [], accounts = null } = {}) {
  const ranked = new Map(order.map((key, index) => [key, index]));
  return Object.values(projects)
    .map((project) => ({ project, agents: Object.values(project.agents).filter(isPresent) }))
    .filter(({ agents }) => agents.length > 0)
    .sort((a, b) => (ranked.get(a.project.key) ?? Infinity) - (ranked.get(b.project.key) ?? Infinity) || compareNames(a.project.name, b.project.name))
    .map(({ project, agents }) => ({
      key: project.key,
      name: project.name,
      themeId: project.template,
      count: agents.length,
      accounts: [...new Set(agents.map((agent) => agentAccountLabel({ accounts, accountId: agent.accountId })).filter(Boolean))],
      tasks: tasksOf(agents),
      members: nested(agents, accounts),
    }));
}
