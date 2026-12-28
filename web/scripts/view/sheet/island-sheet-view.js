import { AGENT_SHEET_TEXT } from "../../data/text/pt-br/agent-sheet.js";
import { CHANGES_TEXT } from "../../data/text/pt-br/changes.js";
import { ISLAND_SHEET_TEXT as TEXT } from "../../data/text/pt-br/island-sheet.js";
import { MEMORY_TEXT } from "../../data/text/pt-br/memory.js";
import { THEMES, themeById } from "../../data/themes.js";
import { WORK_MARKS } from "../../data/work-marks.js";
import { queuedText } from "../../domain/office/queued-messages.js";
import { countPhrase } from "../../domain/text/count-phrase.js";
import { fillPhrase } from "../../domain/text/fill-phrase.js";
import { joinNames } from "../../domain/text/join-names.js";
import { STATUS } from "../office/status-display.js";
import { esc } from "../shared/escape-html.js";
import { formatCost, formatTokens } from "../shared/format.js";
import { icon } from "../shared/icons.js";
import { renderChangeCounts } from "./change-counts-view.js";

const SPOKEN_SEPARATOR = ", ";

const swatchOf = (theme) => `<span class="hq-swatch" style="--swatch:${esc(theme.rug)};--swatch-edge:${esc(theme.divider)}" aria-hidden="true"></span>`;

function themeOption(theme) {
  return `<label class="hq-theme"><input type="radio" name="island-theme" value="${esc(theme.id)}">${swatchOf(theme)}${esc(theme.name)}</label>`;
}

// The island's sheet, in the same drawer as the agent's: who works there, the day's numbers, the theme and closing the room.
export function renderIslandShell() {
  return `<header class="panel-head sheet-head hq-drawer-head">
      <div class="sheet-identity" data-slot="identity"></div>
      <button type="button" class="icon-btn" data-close aria-label="${esc(AGENT_SHEET_TEXT.close)}" title="${esc(AGENT_SHEET_TEXT.closeWithKey)}">${icon("close")}</button>
    </header>
    <div class="sheet-body hq-drawer-body">
      <section class="hq-island-part" aria-labelledby="hq-island-team-title">
        <h3 class="hq-heading" id="hq-island-team-title">${esc(TEXT.team)}</h3>
        <ul class="hq-island-team" data-slot="team"></ul>
      </section>
      <section class="hq-island-part" aria-labelledby="hq-island-day-title">
        <h3 class="hq-heading" id="hq-island-day-title">${esc(TEXT.today)}</h3>
        <dl class="hq-island-day" data-slot="day"></dl>
      </section>
      <section class="hq-island-part" aria-labelledby="hq-island-changes-title">
        <h3 class="hq-heading" id="hq-island-changes-title">${CHANGES_TEXT.islandTitle}</h3>
        <div class="hq-island-changes" data-slot="changes"></div>
      </section>
      <section class="hq-island-part" aria-labelledby="hq-island-memory-title">
        <h3 class="hq-heading" id="hq-island-memory-title">${MEMORY_TEXT.islandTitle}</h3>
        <p class="hq-island-memory" data-slot="memory"></p>
        <button type="button" class="btn btn-sm btn-secondary" data-open-memory-here>${MEMORY_TEXT.openBrain}</button>
      </section>
      <fieldset class="hq-island-part hq-theme-picker">
        <legend class="hq-heading">${esc(TEXT.theme)}</legend>
        <div class="hq-theme-grid">${THEMES.map(themeOption).join("")}</div>
      </fieldset>
      <div class="hq-drawer-actions">
        <button type="button" class="btn btn-sm btn-secondary" data-new-session-here hidden>${esc(TEXT.newSession)}</button>
        <button type="button" class="btn btn-sm btn-ghost" data-close-room>${esc(TEXT.closeRoom)}</button>
      </div>
      <p class="muted hq-drawer-note">${esc(TEXT.closeNote)}</p>
    </div>`;
}

export function renderIslandIdentity({ name, key, themeId }) {
  const theme = themeById(themeId);
  return `${swatchOf(theme)}<div class="identity"><h2 class="panel-title" id="sheet-title">${esc(name)}</h2><p class="muted mono" title="${esc(key)}">${esc(key)} · ${esc(theme.name)}</p></div>`;
}

function dayCell([label, value, { note = "", isWarning = false } = {}]) {
  return `<div${note ? ` title="${esc(note)}"` : ""}><dt>${esc(label)}</dt><dd class="hq-figure${isWarning ? " is-warning" : ""}">${esc(value)}</dd></div>`;
}

export function renderIslandDay(day) {
  return [
    [TEXT.day.sessions, day.sessions],
    [TEXT.day.needsYou, day.needsYou, { isWarning: day.needsYou > 0 }],
    [TEXT.day.prompts, day.prompts],
    [TEXT.day.tools, day.tools],
    [TEXT.day.turns, day.turns],
    [TEXT.day.tokens, formatTokens(day.tokens)],
    [TEXT.day.cost, formatCost(day.costUsd), { note: TEXT.costNote }],
  ].map(dayCell).join("");
}

function queueChip(queued) {
  const text = queuedText(queued);
  return text ? `\n      <span class="hq-member-queue">${esc(text)}</span>` : "";
}

// Seen as a mark and a number, heard as a sentence: the mark and the number alone would read as symbols.
function workChip(className, { kind = null, icon, text, spoken }) {
  const signal = kind ? ` data-signal="${esc(kind)}"` : "";
  const shown = [icon, text].filter(Boolean).map(esc).join(" ");
  const heard = spoken ? `<span class="sr-only">${SPOKEN_SEPARATOR}${esc(spoken)}</span>` : "";
  return `<span class="${className}"${signal}><span aria-hidden="true">${shown}</span>${heard}</span>`;
}

function workChips(work) {
  if (!work) return "";
  return `\n      ${workChip("hq-member-checklist", work.checklist)}${workChip("hq-member-tests", work.lastRun)}`;
}

function memberItem(member) {
  const { glyph, color, sentence } = STATUS[member.status];
  const role = member.kind === "subagent" ? `${member.label} · ${TEXT.subagent}` : member.label;
  return `<li><button type="button" class="hq-member" data-agent="${esc(member.key)}">
      <span class="hq-glyph" style="color:${esc(color)}" aria-hidden="true">${esc(glyph)}</span>
      <span class="hq-member-name"><b>${esc(member.name)}</b> <span class="muted">${esc(role)}</span></span>
      <span class="hq-member-status">${esc(sentence)}</span>${queueChip(member.queued)}${workChips(member.work)}
    </button></li>`;
}

export function renderIslandTeam(team) {
  if (team.length === 0) return `<li class="hq-empty">${esc(TEXT.nobody)}</li>`;
  return team.map(memberItem).join("");
}

function conflictLine({ path, names }) {
  return `<p class="change-conflict"><span class="work-mark" data-signal="conflict" aria-hidden="true">${WORK_MARKS.conflict}</span> ${esc(fillPhrase(CHANGES_TEXT.islandConflict, { names: joinNames(names), path }))}</p>`;
}

export function renderIslandChanges(changes) {
  if (!changes) return `<p>${CHANGES_TEXT.islandEmpty}</p>`;
  return `<p title="${esc(CHANGES_TEXT.islandNote)}">${countPhrase(CHANGES_TEXT.files, changes.files)} ${renderChangeCounts(changes)}</p>${changes.conflicts.map(conflictLine).join("")}`;
}

export const renderIslandMemory = (count) => esc(MEMORY_TEXT.islandCount(count));
