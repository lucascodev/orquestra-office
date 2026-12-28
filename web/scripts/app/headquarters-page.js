import { SHORTCUT_TEXT } from "../data/text/shortcuts.js";
import { WHOLE_ROOM } from "../domain/camera/whole-room.js";
import { layoutHeadquarters } from "../domain/headquarters/headquarters-layout.js";
import { withAgentChanges } from "../domain/office/agent-changes.js";
import { withBuildingAgentNames } from "../domain/office/agent-names.js";
import { areaCensus } from "../domain/office/area-census.js";
import { createCollectorClock } from "../domain/office/collector-clock.js";
import { findAgent } from "../domain/office/find-agent.js";
import { queuedCountOf } from "../domain/office/queued-messages.js";
import { searchEntries } from "../domain/office/search-entries.js";
import { agentWorkSignalOf } from "../domain/work-signals/agent-work-signal.js";
import { createAgentPeek } from "./agent-peek.js";
import { createAgentScreens } from "./agent-screens.js";
import { listenForAgentShortcuts } from "./agent-shortcuts.js";
import { createAwayCard } from "./away-card.js";
import { createDockTabs } from "./dock-tabs.js";
import { createMobileSheet } from "./mobile-sheet.js";
import { createPageCamera } from "./page-camera.js";
import { createPageDrawer } from "./page-drawer.js";
import { switchLanguage } from "./page-language.js";
import { createPageNotices } from "./page-notices.js";
import { createPagePanels } from "./page-panels.js";
import { createPageSearch } from "./page-search.js";
import { EMPTY_STATE, UNPAIRED_MODE } from "./page-state.js";
import { createPanelPlacement } from "./panel-placement.js";
import { createPendingAlert } from "./pending-alert.js";

const ANNOUNCE_DELAY_MS = 100;
const PHONE_QUERY = "(max-width: 719px)";

/** Puts the page together: the map, the panels over it, the drawer, the camera, the search and the keys, all reading one state. */
export function createHeadquartersPage({ hud, headquarters, source, newSessionDialog, devicesDialog, memoryScreen, pluginsDialog, toolboxDialog, libraryDialog, noticesDialog, shortcutsDialog, isOnThisMachine }) {
  const slot = (name) => hud.querySelector(`[data-slot="${name}"]`);
  const phoneQuery = window.matchMedia(PHONE_QUERY);
  const collectorClock = createCollectorClock();
  let state = EMPTY_STATE;

  const stateNow = () => state;
  const clockNow = () => collectorClock.now(Date.now());
  const layoutNow = () => headquarters?.layoutShown() ?? layoutHeadquarters(state.projects);
  const censusNow = () => areaCensus({ layout: layoutNow(), projects: state.projects, stops: headquarters?.destinations() ?? new Map() });
  const agentOf = (agentKey) => findAgent(state.projects, agentKey);

  // Emptied first and filled a moment later, so the same sentence twice in a row is still read out.
  function announce(text) {
    const announcer = slot("announcer");
    announcer.textContent = "";
    setTimeout(() => { announcer.textContent = text; }, ANNOUNCE_DELAY_MS);
  }

  const placement = createPanelPlacement({ hud, headquarters, phoneQuery, isUnpaired: () => state.mode === UNPAIRED_MODE });

  const panels = createPagePanels({
    hud, stateNow, censusNow, clockNow, isOnThisMachine,
    onNoticeChange: placement.placeNotice, onOpenAgent: openAgentFromPanel, onOpenRoom: goToRoom,
  });
  const cameraMovedByHand = () => panels.markRoom(null);

  const pendingAlert = createPendingAlert({
    element: slot("alert"), announce, control: source, clockNow, onLeave: () => headquarters?.element.focus(),
    onOpenAgent: (agentKey, button) => drawer.openAgent(agentKey, { opener: button, focus: "request" }),
  });

  const drawer = createPageDrawer({
    element: slot("drawer"), stateNow, source, headquarters, clockNow, announce, fitMap: placement.fitMap,
    onAgentShown: pendingAlert.showDrawerAgent,
    onNewSession: (projectKey) => newSessionDialog.show(projectKey),
    onOpenMemory: (projectKey) => memoryScreen.open({ projectKey }),
  });

  const screens = createAgentScreens({ agentOf, loadHistory: source.loadHistory, onRead: () => headquarters?.invalidate() });

  function peekFactsOf(agentKey) {
    const found = agentOf(agentKey);
    return found && {
      agent: found.agent, projectName: found.project.name,
      signal: agentWorkSignalOf(found.agent, clockNow()), queued: queuedCountOf(state.outbox, agentKey),
    };
  }

  const peek = createAgentPeek({
    element: slot("peek"), factsOf: peekFactsOf, openAgentKey: drawer.openAgentKey, screens,
    tagOf: (agentKey) => headquarters?.tagOf(agentKey) ?? null,
  });

  const camera = createPageCamera({
    panel: slot("camera"), headquarters, layoutNow, announce,
    onWhole: () => goToRoom(WHOLE_ROOM), onShortcuts: () => shortcutsDialog.show(),
  });

  const mobileSheet = createMobileSheet({ hud, phoneQuery, onChange: placement.fitMap });
  createDockTabs({ dock: hud.querySelector("[data-dock]"), onChange: placement.fitMap });

  // The sheet over a phone's map covers the drawer, so it leaves first.
  function openAgentFromPanel(agentKey, button) {
    mobileSheet.close();
    drawer.openAgent(agentKey, { opener: button });
    placement.fitMap();
  }

  const openAgentFromMap = (agentKey, focus) => drawer.openAgent(agentKey, { opener: headquarters?.tagOf(agentKey), focus });

  // The island's sheet looks the list button up again when it closes, since the list is redrawn every few seconds.
  function goToRoom(room, opener = null) {
    panels.markRoom(room);
    if (room.kind === "whole") drawer.forgetProject();
    if (room.kind === "project") drawer.openIsland(room.id, opener ?? (() => panels.roomButton(room)));
    else mobileSheet.close();
    camera.frameRoom(room);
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

  function showFollowing(followedKey) {
    drawer.showFollowing(followedKey);
    if (followedKey) cameraMovedByHand();
    camera.showFollowing(followedKey ? agentOf(followedKey)?.agent.name ?? null : null);
  }

  const openings = {
    "new-session": () => newSessionDialog.show(drawer.suggestedFolder()),
    memory: () => memoryScreen.open(),
    plugins: () => pluginsDialog.show(),
    toolbox: () => toolboxDialog.show(drawer.focusedProject()),
    library: () => libraryDialog.show(drawer.focusedProject()),
    notices: () => noticesDialog.show(),
  };

  const palette = createPageSearch({
    hud,
    entriesNow: () => searchEntries({
      projects: state.projects, census: censusNow(), pendingCount: state.pending.length,
      isRunnerAvailable: state.runner.isAvailable, isFollowing: Boolean(headquarters?.followedKey()),
    }),
    onAgent: (agentKey, opener) => {
      drawer.openAgent(agentKey, { opener });
      placement.fitMap();
      headquarters?.follow(agentKey);
    },
    onRoom: (room) => {
      goToRoom(room);
      if (room.kind === "area") panels.roomButton(room)?.focus();
    },
    actions: {
      ...openings,
      "go-to-request": goToRequest,
      "frame-whole": () => {
        goToRoom(WHOLE_ROOM);
        headquarters?.element.focus();
      },
      "stop-following": () => headquarters?.stopFollowing(),
      site: () => hud.querySelector("[data-site-link]").click(),
      shortcuts: () => shortcutsDialog.show(),
    },
  });

  listenForAgentShortcuts({
    headquarters, peek, drawer, shortcutsDialog, onRequest: goToRequest, onSearch: palette.open,
    onWrite: (agentKey) => openAgentFromMap(agentKey, "message"),
  });

  const notices = createPageNotices({
    settings: noticesDialog, clockNow, onOpenAgent: (agentKey) => openAgentFromPanel(agentKey, headquarters?.tagOf(agentKey)),
  });

  const awayCard = createAwayCard({
    element: slot("away"), control: source, stateNow, clockNow, announce, onOpenAgent: openAgentFromPanel, onClose: () => headquarters?.element.focus(),
  });

  function receive(next) {
    collectorClock.observe(next, Date.now());
    state = { ...next, projects: withAgentChanges(withBuildingAgentNames(next.projects), next.changes) };
    headquarters?.show(state.projects, state.outbox, { noteCounts: state.memory.counts, docCounts: state.library.counts });
    panels.render();
    pendingAlert.update(state);
    notices.update(state);
    awayCard.update();
    memoryScreen.update(state.memory);
    drawer.update();
    palette.refresh();
  }

  for (const button of hud.querySelectorAll("[data-switch-language]")) button.addEventListener("click", () => switchLanguage());
  hud.querySelector("[data-new-session]").addEventListener("click", openings["new-session"]);
  for (const name of ["memory", "plugins", "toolbox", "library", "notices"]) hud.querySelector(`[data-open-${name}]`).addEventListener("click", openings[name]);
  hud.querySelector("[data-open-devices]").addEventListener("click", () => devicesDialog.show());
  hud.querySelector("[data-requests]").addEventListener("click", goToRequest);

  panels.render();

  return {
    receive, announce, clockNow, cameraMovedByHand, showFollowing,
    hasAgent: (agentKey) => Boolean(agentOf(agentKey)),
    awaitAgent: drawer.awaitAgent, openAgentFromMap: (agentKey) => openAgentFromMap(agentKey),
    pointAtAgent: peek.point, desktopOf: screens.desktopOf, lookAtScreens: screens.look, showView: camera.showView,
    openIslandFromMap: (projectKey) => goToRoom({ kind: "project", id: projectKey }, headquarters?.element),
    openServerFromMap: (projectKey) => memoryScreen.open({ projectKey }),
    openBookcaseFromMap: (projectKey) => libraryDialog.show(projectKey),
    officeProjects: () => Object.values(state.projects).map(({ key, name }) => ({ key, name })),
  };
}
