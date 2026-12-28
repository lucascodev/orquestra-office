export const AGENTS_CARD_TEXT = {
  title: "Agents",
  empty: "No agent working right now. Open Claude Code or Codex in a project and it shows up here.",
  main: "Main",
  subagents: (count) => (count === 1 ? "1 subagent" : `${count} subagents`),
  tasks: (done, total) => `${done}/${total} tasks`,
  agentsSpoken: (count) => (count === 1 ? "1 agent" : `${count} agents`),
  account: (label) => `account ${label}`,
  open: (name) => `Open ${name}'s sheet`,
};
