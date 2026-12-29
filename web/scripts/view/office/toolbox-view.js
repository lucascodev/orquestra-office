import { TOOLBOX_TEXT } from "../../data/text/pt-br/toolbox.js";
import { callOf, isOfCodex, purposeOf } from "../../domain/toolbox/toolbox-guide.js";
import { esc } from "../shared/escape-html.js";
import { ago } from "../shared/format.js";
import { markedWords } from "../shared/marked-words.js";

const projectOption = (project, chosenKey) => `<option value="${esc(project.key)}"${project.key === chosenKey ? " selected" : ""}>${esc(project.name)}</option>`;

export function renderToolboxProjects({ projects, chosenKey }) {
  if (projects.length === 0) return `<option value="">${TOOLBOX_TEXT.everyProject}</option>`;
  return projects.map((project) => projectOption(project, chosenKey)).join("");
}

function renderFilter(name, label, choices, chosen, textOf) {
  const buttons = choices.map(({ value, count }) => `<button type="button" class="chip" data-filter="${name}" data-value="${value}" aria-pressed="${value === chosen}"${count === 0 && value !== chosen ? " disabled" : ""}>${textOf[value]} <span class="chip-count">${count}</span></button>`);
  return `<div class="chips" role="group" aria-label="${label}">${buttons.join("")}</div>`;
}

export function renderToolboxFilters(listed) {
  if (!listed.hasItems) return "";
  return renderFilter("kind", TOOLBOX_TEXT.kindFilter, listed.kinds, listed.kind, TOOLBOX_TEXT.kindChoice)
    + renderFilter("origin", TOOLBOX_TEXT.originFilter, listed.origins, listed.origin, TOOLBOX_TEXT.originChoice);
}

function renderItem(item, words, selected) {
  const { does, when } = purposeOf(item.description);
  const line = does || when;
  return `<li><button type="button" class="browse-item" data-item="${esc(item.id)}"${item.id === selected?.id ? ' aria-current="true"' : ""}>
      <span class="browse-item-head"><b>${markedWords(item.name, words)}</b><span class="kind-mark" data-kind="${item.kind}">${TOOLBOX_TEXT.kindName[item.kind]}</span></span>
      <span class="browse-item-text">${line ? markedWords(line, words) : TOOLBOX_TEXT.noDescription}</span></button></li>`;
}

function renderGroup(group, { words, selected }) {
  return `<section class="browse-group">
      <h3 class="browse-group-title">${TOOLBOX_TEXT.originTitle[group.origin]} <span class="browse-place">${esc(group.from)}</span> <span class="chip-count">${group.items.length}</span></h3>
      <ul>${group.items.map((item) => renderItem(item, words, selected)).join("")}</ul>
    </section>`;
}

export const toolboxSummary = ({ hasItems, total, updatedAt }) => (hasItems ? TOOLBOX_TEXT.summary(total, ago(updatedAt)) : "");

export function renderToolbox(listed) {
  if (!listed.hasItems) return `<p class="browse-empty">${TOOLBOX_TEXT.nothingYet}</p>`;
  if (listed.total === 0) return `<div class="browse-empty"><p>${TOOLBOX_TEXT.nothingFound}</p><button type="button" class="btn btn-sm btn-secondary" data-clear-filters>${TOOLBOX_TEXT.clearFilters}</button></div>`;
  return listed.groups.map((group) => renderGroup(group, listed)).join("");
}

const renderPart = (title, body) => `<section class="guide-part"><h4>${title}</h4>${body}</section>`;

function renderPurpose({ description }, words) {
  const { does, when } = purposeOf(description);
  if (!does && !when) return `<p>${TOOLBOX_TEXT.noDescription} <span class="hq-muted">${TOOLBOX_TEXT.noDescriptionHelp}</span></p>`;
  return (does ? renderPart(TOOLBOX_TEXT.does, `<p>${markedWords(does, words)}</p>`) : "")
    + (when ? renderPart(TOOLBOX_TEXT.when, `<p>${markedWords(when, words)}</p>`) : "");
}

function renderCall(item) {
  const call = callOf(item);
  if (call === null) return "";
  return renderPart(TOOLBOX_TEXT.call, `<div class="guide-call"><code>${esc(call)}</code><button type="button" class="btn btn-sm btn-secondary" data-copy-text="${esc(call)}"></button></div><p class="hq-muted">${TOOLBOX_TEXT.callHelp[item.kind]}</p>`);
}

export function renderToolboxItem(item, words) {
  if (item === null) return "";
  return `<button type="button" class="btn btn-sm btn-ghost browse-back" data-back>${TOOLBOX_TEXT.back}</button>
    <header class="guide-head"><h3 tabindex="-1">${markedWords(item.name, words)}</h3>
      <span class="kind-mark" data-kind="${item.kind}">${TOOLBOX_TEXT.kindName[item.kind]}</span>
      <span class="badge">${isOfCodex(item) ? TOOLBOX_TEXT.tool.codex : TOOLBOX_TEXT.tool.claude}</span></header>
    ${renderPurpose(item, words)}${renderCall(item)}
    ${renderPart(TOOLBOX_TEXT.place, `<p class="browse-place">${esc(TOOLBOX_TEXT.placeOf[item.origin](item.from))}</p>`)}`;
}
