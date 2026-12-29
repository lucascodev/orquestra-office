// Built-in types that say nothing about the job: the role then comes from how the coordinator described the task.
const GENERIC_AGENT_TYPES = new Set(["general-purpose", "fork"]);
const PROMPT_HEAD_LENGTH = 300;
// "Você é o **test-engineer** do projeto" or "You are the `reviewer`": only a marked name counts, never "a helpful assistant".
const MARKED_ROLE = /^\s*(?:voc[eê]\s+[eé]\s+(?:o|a|um|uma)|you\s+are\s+(?:the|a|an))\s+(?:\*\*|`)([A-Za-z][\w.-]{1,39})(?:\*\*|`)/i;

// Without a team, a role-shaped name in the description: "ORQ-203 software-architect plan" is the software-architect.
const HYPHENATED_NAME = /(?<![\w-])([a-z]+(?:-[a-z]+)+)(?![\w-])/;

const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function positionOf(role, text) {
  const match = new RegExp(`(?<![\\w-])${escapeRegExp(role)}(?![\\w-])`, "i").exec(text);
  return match ? match.index : -1;
}

// The team role the text names first, so "test-engineer revisa o frontend-engineer" is the test-engineer.
function firstTeamRoleIn(text, team) {
  if (!text) return null;
  const named = team.map((role) => ({ role, at: positionOf(role, text) })).filter(({ at }) => at >= 0);
  return named.length ? named.reduce((first, other) => (other.at < first.at ? other : first)).role : null;
}

export function subagentRoleOf({ agentType, description, prompt }, team) {
  if (agentType && !GENERIC_AGENT_TYPES.has(agentType)) return agentType;
  const roles = Array.isArray(team) ? team : [];
  const promptHead = String(prompt ?? "").slice(0, PROMPT_HEAD_LENGTH);
  return firstTeamRoleIn(description, roles)
    ?? firstTeamRoleIn(promptHead, roles)
    ?? MARKED_ROLE.exec(promptHead)?.[1]
    ?? HYPHENATED_NAME.exec(String(description ?? ""))?.[1]
    ?? null;
}
