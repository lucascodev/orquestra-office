/** The agent with this key and the project it is in, or null when nobody has it. */
export function findAgent(projects, agentKey) {
  const project = Object.values(projects).find((candidate) => Object.hasOwn(candidate.agents, agentKey));
  return project ? { agent: project.agents[agentKey], project } : null;
}
