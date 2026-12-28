export const TOOLBOX_KIND = Object.freeze({ AGENT: "agent", SKILL: "skill" });
export const TOOLBOX_ORIGIN = Object.freeze({ PROJECT: "project", USER: "user", PLUGIN: "plugin" });

export const SKILL_FILE = "SKILL.md";

// Where agents and skills are kept, from a project's folder or from the user's home: Claude Code keeps both under
// .claude; Codex keeps its agents under .codex and, like other tools, reads skills from .agents.
export const TOOLBOX_PLACES = Object.freeze([
  { kind: TOOLBOX_KIND.AGENT, folder: ".claude/agents", extension: ".md" },
  { kind: TOOLBOX_KIND.SKILL, folder: ".claude/skills" },
  { kind: TOOLBOX_KIND.SKILL, folder: ".agents/skills" },
  { kind: TOOLBOX_KIND.AGENT, folder: ".codex/agents", extension: ".toml" },
]);

export const PLUGIN_PLACES = Object.freeze([
  { kind: TOOLBOX_KIND.AGENT, folder: "agents", extension: ".md" },
  { kind: TOOLBOX_KIND.SKILL, folder: "skills" },
]);
