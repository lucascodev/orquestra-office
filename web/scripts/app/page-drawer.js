import { agentAccountLabel } from "../domain/office/account-usage.js";
import { canReceiveMessages } from "../domain/office/can-receive-messages.js";
import { findAgent } from "../domain/office/find-agent.js";
import { islandFacts } from "../domain/office/island-facts.js";
import { createAgentDrawer } from "./agent-drawer.js";

const NO_MAP = { element: null, followedKey: () => null, follow: () => {}, stopFollowing: () => {}, tagOf: () => null };

/**
 * The drawer fed by the state: opens an agent or an island by its key, keeps it up to date and remembers the last project
 * looked at, which the dialogs start from.
 */
export function createPageDrawer({ element, stateNow, source, headquarters, clockNow, announce, fitMap, onAgentShown, onNewSession, onOpenMemory }) {
  let focusedProjectKey = null;
  let awaitedAgentKey = null;

  const isOpenProject = (projectKey) => projectKey !== null && Object.hasOwn(stateNow().projects, projectKey);

  function agentContext({ agent, project }) {
    const { runner, pending, outbox, inbox, accounts } = stateNow();
    const liveStatus = runner.liveAgents[agent.key] ?? null;
    return {
      request: pending.find((request) => request.agentKey === agent.key) ?? null,
      queued: outbox[agent.key] ?? 0,
      liveStatus,
      liveSession: runner.liveOptions?.[agent.key] ?? null,
      hasMod: inbox.includes(agent.key),
      canReceiveMessages: Boolean(liveStatus) || canReceiveMessages(agent),
      projectName: project.name,
      colleagues: project.agents,
      accountLabel: agentAccountLabel({ accounts, accountId: agent.accountId }),
      isFollowed: headquarters?.followedKey() === agent.key,
    };
  }

  const islandFactsOf = (projectKey) => (isOpenProject(projectKey) ? islandFacts(stateNow().projects[projectKey], stateNow().outbox) : null);
  const islandContext = (projectKey) => ({ canOpenSession: stateNow().runner.isAvailable, memoryCount: stateNow().memory.counts[projectKey] ?? 0 });

  // Opening, closing or switching the drawer resizes it, which is when the alert learns whose request the drawer shows.
  function drawerChanged() {
    fitMap();
    onAgentShown(element.hidden ? null : drawer.openAgentKey());
  }

  const drawer = createAgentDrawer({
    drawer: element, control: source, map: headquarters ?? NO_MAP, onResize: () => drawerChanged(), clockNow,
    island: { announce, onOpenAgent: (agentKey, button) => openAgent(agentKey, { opener: button }), onNewSession, onOpenMemory },
  });

  function openAgent(agentKey, { opener = null, focus = "close" } = {}) {
    const found = findAgent(stateNow().projects, agentKey);
    if (!found) return;
    focusedProjectKey = found.project.key;
    drawer.open(found.agent, agentContext(found), { opener, focus });
    onAgentShown(agentKey);
  }

  function openIsland(projectKey, opener) {
    const facts = islandFactsOf(projectKey);
    if (!facts) return;
    focusedProjectKey = projectKey;
    drawer.openIsland(facts, islandContext(projectKey), { opener });
    fitMap();
  }

  // A session just opened by the person is shown and followed as soon as its agent arrives.
  function showArrival() {
    if (!awaitedAgentKey || !headquarters || !findAgent(stateNow().projects, awaitedAgentKey)) return;
    headquarters.follow(awaitedAgentKey);
    openAgent(awaitedAgentKey);
    awaitedAgentKey = null;
  }

  function awaitAgent(agentKey) {
    awaitedAgentKey = agentKey;
    showArrival();
  }

  function update() {
    const openIslandKey = drawer.openProjectKey();
    if (openIslandKey) drawer.updateIsland(islandFactsOf(openIslandKey), islandContext(openIslandKey));
    const openKey = drawer.openAgentKey();
    if (openKey) {
      const found = findAgent(stateNow().projects, openKey);
      drawer.update(found?.agent ?? null, found ? agentContext(found) : null);
    }
    showArrival();
  }

  return {
    openAgent, openIsland, update, awaitAgent,
    openAgentKey: drawer.openAgentKey, focusOn: drawer.focusOn, showFollowing: drawer.showFollowing,
    focusedProject: () => focusedProjectKey,
    forgetProject: () => { focusedProjectKey = null; },
    suggestedFolder: () => (isOpenProject(focusedProjectKey) ? focusedProjectKey : ""),
  };
}
