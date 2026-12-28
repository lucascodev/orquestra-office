import { AGENT_SHEET_TEXT as TEXT } from "../../data/text/pt-br/agent-sheet.js";
import { CHECKLIST_TEXT, WORK_TABS_LABEL } from "../../data/text/pt-br/work-sheet.js";
import { agentActionText } from "../../domain/office/agent-action-text.js";
import { statusOf } from "../../domain/office/agent-status.js";
import { countPhrase } from "../../domain/text/count-phrase.js";
import { fillPhrase } from "../../domain/text/fill-phrase.js";
import { checklistProgress } from "../../domain/work-sheet/checklist-progress.js";
import { FIRST_TAB } from "../../domain/work-sheet/work-tabs.js";
import { STATUS } from "../office/status-display.js";
import { esc } from "../shared/escape-html.js";
import { ago } from "../shared/format.js";
import { icon } from "../shared/icons.js";
import { renderComposer } from "./composer-view.js";
import { workPanelId, workTabId } from "./work-tabs-view.js";

const INTERRUPT = `<button class="btn btn-sm btn-secondary" data-live="interrupt">${esc(TEXT.interrupt)}</button>`;
const STOP = `<button class="btn btn-sm btn-ghost" data-live="stop">${esc(TEXT.stop)}</button>`;

function paneHead(isLive, liveTools) {
  const title = isLive
    ? `<span class="pane-title"><span class="live-dot" aria-hidden="true"></span>${esc(TEXT.liveTerminal)}</span>`
    : `<span class="pane-title">${esc(TEXT.terminal)}</span>`;
  return `<header class="pane-head">${title}
    <span class="pane-tools">${isLive ? liveTools : `<span class="badge">${esc(TEXT.readOnly)}</span>`}
      <button type="button" class="icon-btn" data-expand aria-pressed="false" aria-label="${esc(TEXT.expandTerminal)}" title="${esc(TEXT.expand)}">${icon("expand")}</button></span>
  </header>`;
}

function renderPane(isLive, liveTools) {
  return `<section class="pane" data-pane aria-label="${esc(isLive ? TEXT.liveTerminal : TEXT.readOnlyTerminal)}">
        ${paneHead(isLive, liveTools)}
        <div class="pane-scroll">
          <div class="pane-body" data-slot="history" tabindex="0"></div>
          <button type="button" class="btn btn-sm btn-secondary pane-jump" data-jump hidden>↓ ${esc(TEXT.newLines)}</button>
        </div>
        <div class="pane-request" data-slot="pending"></div>
        <footer class="pane-foot" data-slot="history-foot"></footer>
      </section>`;
}

export function renderDrawerIdentity(agent, { mark, origin, projectName, accountLabel = null }) {
  const about = [...new Set([agent.label, origin]), projectName, accountLabel && fillPhrase(TEXT.account, { label: accountLabel })].filter(Boolean).join(" · ");
  const task = agent.task ? `<p class="identity-task" title="${esc(agent.task)}">${esc(agent.task)}</p>` : "";
  return `${mark}<div class="identity"><h2 class="panel-title" id="sheet-title">${esc(agent.name)}</h2><p class="muted">${esc(about)}</p>${task}</div>`;
}

function checklistStep(agent) {
  const progress = checklistProgress(agent.checklist);
  if (!progress?.current) return "";
  return ` · ${fillPhrase(CHECKLIST_TEXT.step, { position: progress.current.position, total: progress.total })}`;
}

export function renderDrawerStatus(agent) {
  const { glyph, color, sentence } = STATUS[statusOf(agent)];
  const action = agentActionText(agent);
  const facts = [fillPhrase(TEXT.updated, { when: ago(agent.updatedAt) }), countPhrase(TEXT.tools, agent.tools ?? 0), fillPhrase(TEXT.started, { when: ago(agent.startedAt) })];
  return `<span class="hq-drawer-glyph" style="color:${color}" aria-hidden="true">${glyph}</span>
    <span><b>${esc(sentence)}</b>${action ? ` · ${esc(action)}` : ""}
      <span class="hq-drawer-when">${esc(facts.join(" · "))}${checklistStep(agent)}</span></span>`;
}

function hintOf(isLive, hasMod) {
  if (isLive) return TEXT.delivery.live;
  return hasMod ? TEXT.delivery.mod : TEXT.delivery.queued;
}

function renderNow({ agentName, canReceiveMessages, isLive, isFollowed, liveSession = null, hasMod = false }) {
  return `<div class="hq-drawer-actions">
        <button type="button" class="btn btn-sm btn-secondary" data-action="follow" aria-pressed="${isFollowed}">${esc(TEXT.follow)}</button>${isLive ? `
        ${INTERRUPT}` : ""}
      </div>
      ${renderPane(isLive, STOP)}
      ${canReceiveMessages ? renderComposer({ agentName, hint: hintOf(isLive, hasMod), hasMod, sessionOptions: isLive ? { model: liveSession?.model ?? null, mode: liveSession?.mode ?? null } : null }) : `<p class="muted hq-drawer-note">${esc(TEXT.noMessages)}</p>`}`;
}

const WORK_PANELS = ["todos", "plan", "tests", "changes"];

function workPanel(id) {
  return `<div class="work-panel" role="tabpanel" id="${workPanelId(id)}" aria-labelledby="${workTabId(id)}" tabindex="0" data-work-panel="${id}" hidden><div data-slot="${id}"></div></div>`;
}

// With the tabs, what was the whole drawer becomes the Agora tab, and the list, the plan, the tests and the changes get one tab each.
function renderTabbedBody(options) {
  return `<div class="work-tabs" role="tablist" aria-label="${WORK_TABS_LABEL}" data-slot="work-tabs"></div>
      <div class="work-panel work-panel-now" role="tabpanel" id="${workPanelId(FIRST_TAB)}" aria-labelledby="${workTabId(FIRST_TAB)}" data-work-panel="${FIRST_TAB}">
      ${renderNow(options)}
      </div>
      ${WORK_PANELS.map(workPanel).join("\n      ")}`;
}

// The drawer of the headquarters, as in the approved mock-up: who, what now, follow and interrupt, the terminal, then the message.
// A Claude Code session also gets the tabs for its list, its plan, its tests and its changes.
export function renderDrawerShell({ hasWorkTabs = false, ...options }) {
  return `<header class="panel-head sheet-head hq-drawer-head">
      <div class="sheet-identity" data-slot="identity"></div>
      <button type="button" class="icon-btn" data-close aria-label="${esc(TEXT.close)}" title="${esc(TEXT.closeWithKey)}">${icon("close")}</button>
    </header>
    <div class="sheet-body hq-drawer-body${hasWorkTabs ? " has-work-tabs" : ""}">
      <p class="hq-drawer-status" data-slot="facts"></p>
      ${hasWorkTabs ? renderTabbedBody(options) : renderNow(options)}
    </div>`;
}
