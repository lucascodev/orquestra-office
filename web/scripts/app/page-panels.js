import { WHOLE_ROOM } from "../domain/camera/whole-room.js";
import { accountUsage } from "../domain/office/account-usage.js";
import { agentsRoster } from "../domain/office/agents-roster.js";
import { dayTimeline } from "../domain/office/day-timeline.js";
import { localDayStart } from "../domain/shared/local-day-start.js";
import { latestWorkEvent } from "../domain/work-signals/latest-work-event.js";
import { renderAccounts } from "../view/hud/accounts-view.js";
import { renderAgentsCard } from "../view/hud/agents-card-view.js";
import { renderAreaList } from "../view/hud/area-list-view.js";
import { renderConnection } from "../view/hud/connection-view.js";
import { renderDayTimeline } from "../view/hud/day-timeline-view.js";
import { renderLegend } from "../view/hud/legend-view.js";
import { requestsButtonLabel } from "../view/hud/pending-alert-view.js";
import { renderUnpaired } from "../view/office/pairing-view.js";
import { renderSecurityNotice } from "../view/office/security-notice-view.js";
import { LIVE_MODE, MODES_WITH_DEVICES, UNPAIRED_MODE } from "./page-state.js";
import { createHtmlWriter, createPressGuard, keepingFocus } from "./redraw.js";

const CENSUS_REFRESH_MS = 2_000;
const DAY_REFRESH_MS = 30_000;
const ROOM_ATTRIBUTE = { whole: "frame", project: "project", area: "area" };

const roomSelectorOf = (room) => `[data-${ROOM_ATTRIBUTE[room.kind]}="${CSS.escape(room.id)}"]`;

function roomOfButton(button) {
  if (button.dataset.project !== undefined) return { kind: "project", id: button.dataset.project };
  if (button.dataset.area !== undefined) return { kind: "area", id: button.dataset.area };
  return WHOLE_ROOM;
}

/** The panels that only show the state: rooms, agents, the day, accounts, the notice and the buttons at the top. */
export function createPagePanels({ hud, stateNow, censusNow, clockNow, isOnThisMachine, onNoticeChange, onOpenAgent, onOpenRoom }) {
  const slot = (name) => hud.querySelector(`[data-slot="${name}"]`);
  const rooms = slot("rooms");
  const agentsCard = slot("agents");
  const notice = slot("notice");
  // Held from the start: on a phone the panel moves after the drawer, where the island's sheet has a slot of the same name.
  const dayPanel = slot("day");
  const devicesButton = hud.querySelector("[data-open-devices]");
  const newSessionButton = hud.querySelector("[data-new-session]");
  const pluginsButton = hud.querySelector("[data-open-plugins]");
  const runnerOff = hud.querySelector("[data-runner-off]");
  const requestsButton = hud.querySelector("[data-requests]");
  const setHtml = createHtmlWriter();
  const whenReleased = createPressGuard([rooms, agentsCard]);
  let currentRoom = WHOLE_ROOM;

  const renderRooms = whenReleased(() => keepingFocus(rooms, () => setHtml(rooms, renderAreaList(censusNow(), currentRoom))));

  const renderAgents = whenReleased(() => {
    const { projects, accounts } = stateNow();
    const order = censusNow().projects.map((project) => project.key);
    keepingFocus(agentsCard, () => setHtml(agentsCard, renderAgentsCard(agentsRoster(projects, { order, accounts }))));
  });

  function renderDay() {
    const { projects, timeline } = stateNow();
    const now = clockNow();
    const dayStart = localDayStart(now);
    keepingFocus(dayPanel, () => setHtml(dayPanel, renderDayTimeline(dayTimeline(timeline, { now, dayStart }), latestWorkEvent(projects, { dayStart }))));
  }

  // Not paired, the page says how to pair; paired and live, it warns about old hooks or a missing secret.
  function noticeHtml({ mode, security }) {
    if (mode === UNPAIRED_MODE) return renderUnpaired({ isOnThisMachine, isSecretMissing: security?.isSecretMissing === true });
    return mode === LIVE_MODE ? renderSecurityNotice(security) : "";
  }

  function renderNotice(state) {
    const html = noticeHtml(state);
    setHtml(notice, html);
    notice.hidden = html === "";
    notice.classList.toggle("is-blocking", state.mode === UNPAIRED_MODE);
    onNoticeChange();
  }

  function renderButtons({ mode, pending, runner }) {
    requestsButton.querySelector("[data-requests-count]").textContent = String(pending.length);
    requestsButton.setAttribute("aria-label", requestsButtonLabel(pending.length));
    requestsButton.setAttribute("aria-disabled", String(pending.length === 0));
    devicesButton.hidden = !MODES_WITH_DEVICES.has(mode);
    newSessionButton.hidden = !runner.isAvailable;
    pluginsButton.hidden = !runner.isAvailable;
    runnerOff.hidden = mode !== LIVE_MODE || runner.isAvailable;
  }

  function render() {
    const state = stateNow();
    setHtml(slot("connection"), renderConnection(state.mode));
    renderButtons(state);
    renderNotice(state);
    setHtml(slot("accounts"), renderAccounts(accountUsage(state)));
    renderRooms();
    renderAgents();
    renderDay();
  }

  // No room is the current one after the person moves the camera by hand.
  function markRoom(room) {
    if (room === currentRoom) return;
    currentRoom = room;
    renderRooms();
  }

  agentsCard.addEventListener("click", (event) => {
    const agent = event.target.closest("[data-agent]");
    if (agent) {
      onOpenAgent(agent.dataset.agent, agent);
      return;
    }
    const project = event.target.closest("[data-project]");
    if (project) onOpenRoom({ kind: "project", id: project.dataset.project }, project);
  });
  rooms.addEventListener("click", (event) => {
    const button = event.target.closest("[data-project], [data-area], [data-frame]");
    if (button) onOpenRoom(roomOfButton(button));
  });
  dayPanel.addEventListener("click", (event) => {
    const button = event.target.closest("[data-agent]");
    if (button) onOpenAgent(button.dataset.agent, button);
  });

  setHtml(slot("legend"), renderLegend());
  setInterval(renderRooms, CENSUS_REFRESH_MS);
  setInterval(renderDay, DAY_REFRESH_MS);

  return { render, markRoom, roomButton: (room) => rooms.querySelector(roomSelectorOf(room)) };
}
