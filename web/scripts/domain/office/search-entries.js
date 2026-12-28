import { SEARCH_TEXT } from "../../data/text/pt-br/search.js";
import { agentActionText } from "./agent-action-text.js";
import { statusOf } from "./agent-status.js";

const ACTIONS = [
  { id: "go-to-request", isOffered: ({ pendingCount }) => pendingCount > 0 },
  { id: "new-session", isOffered: ({ isRunnerAvailable }) => isRunnerAvailable },
  { id: "memory", isOffered: () => true },
  { id: "library", isOffered: () => true },
  { id: "toolbox", isOffered: () => true },
  { id: "plugins", isOffered: ({ isRunnerAvailable }) => isRunnerAvailable },
  { id: "frame-whole", isOffered: () => true },
  { id: "stop-following", isOffered: ({ isFollowing }) => isFollowing },
  { id: "notices", isOffered: () => true },
  { id: "shortcuts", isOffered: () => true },
  { id: "site", isOffered: () => true },
];

const agentEntry = (agent, room) => ({
  key: agent.key, name: agent.name, label: agent.label, room, status: statusOf(agent), doing: agentActionText(agent),
});

// Everything the Ctrl K search can find right now: the agents, the rooms on the floor and the actions that apply.
export function searchEntries({ projects, census, pendingCount, isRunnerAvailable, isFollowing }) {
  const now = { pendingCount, isRunnerAvailable, isFollowing };
  return {
    agents: Object.values(projects).flatMap((project) => Object.values(project.agents).map((agent) => agentEntry(agent, project.name))),
    rooms: [
      ...census.projects.map(({ key, name }) => ({ id: key, kind: "project", name })),
      ...census.areas.map(({ id, name }) => ({ id, kind: "area", name })),
    ],
    actions: ACTIONS.filter((action) => action.isOffered(now)).map(({ id }) => ({ id, label: SEARCH_TEXT.actionLabels[id] })),
  };
}
