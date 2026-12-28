import { SHORTCUT_TEXT } from "../data/text/pt-br/shortcuts.js";
import { KEY_ZOOM_FACTOR } from "../domain/camera/camera-commands.js";
import { areaBounds, projectBounds } from "../domain/camera/frame-target.js";
import { WHOLE_ROOM } from "../domain/camera/whole-room.js";
import { layoutHeadquarters } from "../domain/headquarters/headquarters-layout.js";
import { agentAccountLabel } from "../domain/office/account-usage.js";
import { withBuildingAgentNames } from "../domain/office/agent-names.js";
import { areaCensus } from "../domain/office/area-census.js";
import { canReceiveMessages } from "../domain/office/can-receive-messages.js";
import { createCollectorClock } from "../domain/office/collector-clock.js";
import { islandFacts } from "../domain/office/island-facts.js";
import { shortcutTarget } from "../domain/office/page-shortcuts.js";
import { queuedCountOf } from "../domain/office/queued-messages.js";
import { searchEntries } from "../domain/office/search-entries.js";
import { ownValueOf } from "../domain/shared/own-value.js";
import { agentWorkSignalOf } from "../domain/work-signals/agent-work-signal.js";
import { followingStoppedText, renderCameraControls, renderFollowing } from "../view/hud/camera-controls-view.js";
import { createAgentDrawer } from "./agent-drawer.js";
import { createAgentPeek } from "./agent-peek.js";
import { createAgentScreens } from "./agent-screens.js";
import { createCommandPalette } from "./command-palette.js";
import { createDockTabs } from "./dock-tabs.js";
import { listenForPageShortcuts } from "./keyboard-shortcuts.js";
import { createMinimap } from "./minimap.js";
import { createMobileSheet } from "./mobile-sheet.js";
import { createPagePanels } from "./page-panels.js";
import { EMPTY_STATE, UNPAIRED_MODE } from "./page-state.js";
import { createPanelPlacement } from "./panel-placement.js";
import { createPendingAlert } from "./pending-alert.js";

const ANNOUNCE_DELAY_MS = 100;
const PHONE_QUERY = "(max-width: 719px)";
const NO_MAP = { element: null, followedKey: () => null, follow: () => {}, stopFollowing: () => {}, tagOf: () => null };
const APPLE_PLATFORM = /mac|iphone|ipad/i;
const APPLE_SEARCH_KEYS = "⌘ K";

const isApplePlatform = () => APPLE_PLATFORM.test(navigator.userAgentData?.platform ?? navigator.platform ?? "");

// The floating panels around the full-window map: they read the state and tell the map where it is free to frame.
export function createHeadquartersPage({ hud, headquarters, source, newSessionDialog, devicesDialog, memoryScreen, pluginsDialog, toolboxDialog, libraryDialog, shortcutsDialog, isOnThisMachine }) {
  const slot = (name) => hud.querySelector(`[data-slot="${name}"]`);
  const phoneQuery = window.matchMedia(PHONE_QUERY);
  let state = EMPTY_STATE;
  const collectorClock = createCollectorClock();
  let awaitedAgentKey = null;
  let focusedProjectKey = null;

  const placement = createPanelPlacement({ hud, headquarters, phoneQuery, isUnpaired: () => state.mode === UNPAIRED_MODE });

  const clockNow = () => collectorClock.now(Date.now());
  const layoutNow = () => headquarters?.layoutShown() ?? layoutHeadquarters(state.projects);
  const censusNow = () => areaCensus({ layout: layoutNow(), projects: state.projects, stops: headquarters?.destinations() ?? new Map() });

  // The sheet over a phone's map covers the drawer, so it leaves first.
  function openAgentFromPanel(agentKey, button) {
    mobileSheet.close();
    openAgent(agentKey, { opener: button });
    placement.fitMap();
  }

  const panels = createPagePanels({
    hud, stateNow: () => state, censusNow, clockNow, isOnThisMachine,
    onNoticeChange: placement.placeNotice, onOpenAgent: openAgentFromPanel, onOpenRoom: (room, opener) => goToRoom(room, opener),
  });
  const cameraMovedByHand = () => panels.markRoom(null);

  function followArrival() {
    if (!awaitedAgentKey || !headquarters) return;
    const isHere = Object.values(state.projects).some((project) => Object.hasOwn(project.agents, awaitedAgentKey));
    if (!isHere) return;
    headquarters.follow(awaitedAgentKey);
    openAgent(awaitedAgentKey);
    awaitedAgentKey = null;
  }

  function findAgent(agentKey) {
    const project = Object.values(state.projects).find((candidate) => Object.hasOwn(candidate.agents, agentKey));
    return project ? { agent: project.agents[agentKey], project } : null;
  }

  function drawerContext({ agent, project }) {
    const liveStatus = state.runner.liveAgents[agent.key] ?? null;
    return {
      request: state.pending.find((request) => request.agentKey === agent.key) ?? null,
      queued: state.outbox[agent.key] ?? 0,
      liveStatus,
      liveSession: state.runner.liveOptions?.[agent.key] ?? null,
      hasMod: state.inbox.includes(agent.key),
      canReceiveMessages: Boolean(liveStatus) || canReceiveMessages(agent),
      projectName: project.name,
      colleagues: project.agents,
      accountLabel: agentAccountLabel({ accounts: state.accounts, accountId: agent.accountId }),
      isFollowed: headquarters?.followedKey() === agent.key,
    };
  }

  function openAgent(agentKey, { opener = null, focus = "close" } = {}) {
    const found = findAgent(agentKey);
    if (!found) return;
    focusedProjectKey = found.project.key;
    drawer.open(found.agent, drawerContext(found), { opener, focus });
    pendingAlert.showDrawerAgent(agentKey);
  }

  const openAgentFromMap = (agentKey) => openAgent(agentKey, { opener: headquarters?.tagOf(agentKey) });

  const islandFactsOf = (projectKey) => (Object.hasOwn(state.projects, projectKey) ? islandFacts(state.projects[projectKey], state.outbox) : null);
  const islandContext = (projectKey) => ({ canOpenSession: state.runner.isAvailable, memoryCount: state.memory.counts[projectKey] ?? 0 });
  const suggestedFolder = () => (focusedProjectKey && Object.hasOwn(state.projects, focusedProjectKey) ? focusedProjectKey : "");

  function openIsland(projectKey, opener) {
    const facts = islandFactsOf(projectKey);
    if (!facts) return;
    focusedProjectKey = projectKey;
    drawer.openIsland(facts, islandContext(projectKey), { opener });
    placement.fitMap();
  }

  function updateDrawer() {
    const openIslandKey = drawer.openProjectKey();
    if (openIslandKey) drawer.updateIsland(islandFactsOf(openIslandKey), islandContext(openIslandKey));
    const openKey = drawer.openAgentKey();
    if (!openKey) return;
    const found = findAgent(openKey);
    drawer.update(found?.agent ?? null, found ? drawerContext(found) : null);
  }

  function receive(next) {
    collectorClock.observe(next, Date.now());
    state = { ...next, projects: withBuildingAgentNames(next.projects) };
    headquarters?.show(state.projects, state.outbox, { noteCounts: state.memory.counts, docCounts: state.library.counts });
    panels.render();
    pendingAlert.update(state);
    memoryScreen.update(state.memory);
    updateDrawer();
    palette.refresh();
    followArrival();
  }

  function awaitAgent(agentKey) {
    awaitedAgentKey = agentKey;
    followArrival();
  }

  // Emptied first and filled a moment later, so the same sentence twice in a row is still read out.
  function announce(text) {
    const announcer = slot("announcer");
    announcer.textContent = "";
    setTimeout(() => { announcer.textContent = text; }, ANNOUNCE_DELAY_MS);
  }

  const pendingAlert = createPendingAlert({
    element: slot("alert"), announce, control: source, clockNow, onLeave: () => headquarters?.element.focus(),
    onOpenAgent: (agentKey, button) => openAgent(agentKey, { opener: button, focus: "request" }),
  });

  const drawer = createAgentDrawer({
    drawer: slot("drawer"), control: source, map: headquarters ?? NO_MAP, onResize: () => drawerChanged(), clockNow,
    island: {
      announce,
      onOpenAgent: (agentKey, button) => openAgent(agentKey, { opener: button }),
      onNewSession: (projectKey) => newSessionDialog.show(projectKey),
      onOpenMemory: (projectKey) => memoryScreen.open({ projectKey }),
    },
  });

  function peekFactsOf(agentKey) {
    const found = findAgent(agentKey);
    return found && {
      agent: found.agent, projectName: found.project.name,
      signal: agentWorkSignalOf(found.agent, clockNow()), queued: queuedCountOf(state.outbox, agentKey),
    };
  }

  const screens = createAgentScreens({ agentOf: findAgent, loadHistory: source.loadHistory, onRead: () => headquarters?.invalidate() });

  const peek = createAgentPeek({
    element: slot("peek"), factsOf: peekFactsOf, openAgentKey: drawer.openAgentKey, screens,
    tagOf: (agentKey) => headquarters?.tagOf(agentKey) ?? null,
  });

  // Opening, closing or switching the drawer resizes it, which is when the alert learns whose request the drawer shows.
  function drawerChanged() {
    placement.fitMap();
    pendingAlert.showDrawerAgent(slot("drawer").hidden ? null : drawer.openAgentKey());
  }

  function frameRoom(room) {
    if (!headquarters) return;
    if (room.kind === "whole") headquarters.frameWhole();
    if (room.kind === "project") headquarters.frame(projectBounds(layoutNow(), room.id));
    if (room.kind === "area") headquarters.frame(areaBounds(layoutNow(), room.id));
  }

  // The island's sheet looks the list button up again when it closes, since the list is redrawn every few seconds.
  function goToRoom(room, opener = null) {
    panels.markRoom(room);
    if (room.kind === "whole") focusedProjectKey = null;
    if (room.kind === "project") openIsland(room.id, opener ?? (() => panels.roomButton(room)));
    else mobileSheet.close();
    frameRoom(room);
  }

  const searchEntriesNow = () => searchEntries({
    projects: state.projects, census: censusNow(), pendingCount: state.pending.length,
    isRunnerAvailable: state.runner.isAvailable, isFollowing: Boolean(headquarters?.followedKey()),
  });

  function goToCommonRoom(areaId) {
    const room = { kind: "area", id: areaId };
    goToRoom(room);
    panels.roomButton(room)?.focus();
  }

  function goToRequest() {
    const alertElement = slot("alert");
    if (alertElement.hidden) {
      announce(SHORTCUT_TEXT.noRequest);
      return;
    }
    mobileSheet.close();
    alertElement.focus();
  }

  const SEARCH_ACTIONS = {
    "go-to-request": goToRequest,
    "new-session": () => newSessionDialog.show(suggestedFolder()),
    memory: () => memoryScreen.open(),
    plugins: () => pluginsDialog.show(),
    toolbox: () => toolboxDialog.show(focusedProjectKey),
    library: () => libraryDialog.show(focusedProjectKey),
    "frame-whole": () => {
      goToRoom(WHOLE_ROOM);
      headquarters?.element.focus();
    },
    "stop-following": () => headquarters?.stopFollowing(),
    site: () => hud.querySelector("[data-site-link]").click(),
    shortcuts: () => shortcutsDialog.show(),
  };

  // An agent opens in the drawer with the camera following it; a room is framed as from the list; an action does its thing.
  const SEARCH_CHOICES = {
    agent: ({ id }, opener) => {
      openAgent(id, { opener });
      placement.fitMap();
      headquarters?.follow(id);
    },
    room: ({ id, room }) => (room === "project" ? goToRoom({ kind: "project", id }) : goToCommonRoom(id)),
    action: ({ id }) => ownValueOf(SEARCH_ACTIONS, id)?.(),
  };

  const palette = createCommandPalette({
    dialog: slot("search"),
    entries: searchEntriesNow,
    onChoose: (choice, opener) => ownValueOf(SEARCH_CHOICES, choice.kind)?.(choice, opener),
  });

  const CAMERA_ACTIONS = {
    in: () => headquarters?.zoomAtCenter(KEY_ZOOM_FACTOR),
    out: () => headquarters?.zoomAtCenter(1 / KEY_ZOOM_FACTOR),
    whole: () => goToRoom(WHOLE_ROOM),
    unfollow: () => headquarters?.stopFollowing(),
    shortcuts: () => shortcutsDialog.show(),
  };

  // With nobody pointed at, opened or followed, the search is where an agent is chosen.
  const withTargetAgent = (act) => () => {
    const agentKey = shortcutTarget({ peekedKey: peek.pointedKey(), openKey: drawer.openAgentKey(), followedKey: headquarters?.followedKey() });
    if (agentKey) act(agentKey);
    else palette.open();
  };

  function toggleFollowing(agentKey) {
    if (headquarters?.followedKey() === agentKey) headquarters.stopFollowing();
    else headquarters?.follow(agentKey);
  }

  // Opening again the sheet that is already open would throw away what was being written in it.
  function writeTo(agentKey) {
    peek.hide();
    if (drawer.openAgentKey() === agentKey) drawer.focusOn("message");
    else openAgent(agentKey, { opener: headquarters?.tagOf(agentKey), focus: "message" });
  }

  const PAGE_SHORTCUT_ACTIONS = {
    request: goToRequest,
    follow: withTargetAgent(toggleFollowing),
    write: withTargetAgent(writeTo),
    help: () => shortcutsDialog.show(),
  };
  listenForPageShortcuts((shortcut) => PAGE_SHORTCUT_ACTIONS[shortcut](), { areOn: shortcutsDialog.areOn });

  const cameraPanel = slot("camera");
  cameraPanel.innerHTML = renderCameraControls();
  const following = cameraPanel.querySelector('[data-slot="following"]');
  const minimap = createMinimap({ canvas: cameraPanel.querySelector("[data-minimap]"), onPick: (point) => headquarters?.centerOn(point) });
  let followedName = null;

  // Says who the camera follows next to its buttons, and out loud when it stops, since a drag or a room button ends it.
  function showFollowing(followedKey) {
    drawer.showFollowing(followedKey);
    if (followedKey) cameraMovedByHand();
    const name =followedKey ? findAgent(followedKey)?.agent.name ?? null : null;
    if (name === followedName) return;
    if (!name && followedName) announce(followingStoppedText(followedName));
    followedName = name;
    const hadFocus = following.contains(document.activeElement);
    following.innerHTML = name ? renderFollowing(name) : "";
    following.hidden = !name;
    if (hadFocus) headquarters?.element.focus();
  }

  cameraPanel.addEventListener("click", (event) => {
    const button = event.target.closest("[data-camera]");
    if (button) CAMERA_ACTIONS[button.dataset.camera]?.();
  });
  hud.querySelector("[data-new-session]").addEventListener("click", () => newSessionDialog.show(suggestedFolder()));
  hud.querySelector("[data-open-plugins]").addEventListener("click", () => pluginsDialog.show());
  hud.querySelector("[data-open-toolbox]").addEventListener("click", () => toolboxDialog.show(focusedProjectKey));
  hud.querySelector("[data-open-library]").addEventListener("click", () => libraryDialog.show(focusedProjectKey));
  hud.querySelector("[data-open-memory]").addEventListener("click", () => memoryScreen.open());
  hud.querySelector("[data-open-devices]").addEventListener("click", () => devicesDialog.show());
  hud.querySelector("[data-open-search]").addEventListener("click", palette.open);
  const mobileSheet = createMobileSheet({ hud, phoneQuery, onChange: () => placement.fitMap() });
  createDockTabs({ dock: hud.querySelector("[data-dock]"), onChange: () => placement.fitMap() });
  hud.querySelector("[data-requests]").addEventListener("click", goToRequest);
  if (isApplePlatform()) hud.querySelector("[data-search-keys]").textContent = APPLE_SEARCH_KEYS;

  panels.render();

  return {
    receive, awaitAgent, openAgentFromMap, pointAtAgent: peek.point, desktopOf: screens.desktopOf, lookAtScreens: screens.look, showFollowing, showView: minimap.draw,
    openIslandFromMap: (projectKey) => goToRoom({ kind: "project", id: projectKey }, headquarters?.element),
    openServerFromMap: (projectKey) => memoryScreen.open({ projectKey }),
    openBookcaseFromMap: (projectKey) => libraryDialog.show(projectKey),
    cameraMovedByHand, clockNow, state: () => state,
    announce,
    officeProjects: () => Object.values(state.projects).map(({ key, name }) => ({ key, name })),
  };
}
