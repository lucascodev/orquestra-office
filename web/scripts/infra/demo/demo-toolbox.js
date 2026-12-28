import { DEMO_TOOLS } from "./text/toolbox.js";

const agent = ([name, description], origin, from) => ({ kind: "agent", name, description, origin, from });
const skill = ([name, description], origin, from) => ({ kind: "skill", name, description, origin, from });

const SHARED = [
  agent(DEMO_TOOLS.reviewer, "user", ".claude/agents"),
  agent(DEMO_TOOLS.tester, "user", ".claude/agents"),
  agent(DEMO_TOOLS.writer, "user", ".claude/agents"),
  agent(DEMO_TOOLS.debugger, "user", ".codex/agents"),
  skill(DEMO_TOOLS.reviewPr, "user", ".claude/skills"),
  skill(DEMO_TOOLS.writeSpec, "user", ".claude/skills"),
  skill(DEMO_TOOLS.changelog, "user", ".agents/skills"),
  agent(DEMO_TOOLS.memorialist, "plugin", "orquestra-office"),
  skill(DEMO_TOOLS.memory, "plugin", "orquestra-office"),
  skill(DEMO_TOOLS.handoff, "plugin", "orquestra-office"),
  skill(DEMO_TOOLS.designToCode, "plugin", "figma"),
];

const OF_PROJECT = [
  agent(DEMO_TOOLS.frontend, "project", ".claude/agents"),
  agent(DEMO_TOOLS.backend, "project", ".claude/agents"),
  skill(DEMO_TOOLS.deploy, "project", ".claude/skills"),
];

export function demoToolbox(projects, now) {
  return {
    shared: { updatedAt: now, items: SHARED.map((item) => ({ ...item })) },
    projects: Object.values(projects).map(({ key, name }) => ({ key, name, updatedAt: now, items: OF_PROJECT.map((item) => ({ ...item })) })),
  };
}
