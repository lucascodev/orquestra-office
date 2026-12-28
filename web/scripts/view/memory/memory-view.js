import { MEMORY_TEXT } from "../../data/text/pt-br/memory.js";
import { isKeptByClaude } from "../../domain/memory/memory-notes.js";
import { esc } from "../shared/escape-html.js";
import { ago } from "../shared/format.js";
import { markedWords } from "../shared/marked-words.js";
import { renderNoteMarkdown } from "./note-markdown.js";

const NOTE_TITLE_LIMIT = 120;
const NOTE_TEXT_LIMIT = 4000;
const SOURCE_TEXT = Object.freeze({ agent: MEMORY_TEXT.byAgent, person: MEMORY_TEXT.byPerson, claude: MEMORY_TEXT.byClaude });

export function renderProjectOptions(projects, selectedKey) {
  const all = `<option value=""${selectedKey ? "" : " selected"}>${MEMORY_TEXT.allProjects}</option>`;
  return all + projects.map(({ key, name, count }) => `<option value="${esc(key)}"${key === selectedKey ? " selected" : ""}>${esc(name)} (${count})</option>`).join("");
}

export function renderShelfFilters({ shelves, shelf, matchingCount }) {
  if (shelves.length < 2 && !shelf) return "";
  const chip = (id, text, count) => `<button type="button" class="chip" data-shelf="${id}" aria-pressed="${id === (shelf ?? "")}">${text} <span class="chip-count">${count}</span></button>`;
  const chips = [chip("", MEMORY_TEXT.allShelves, matchingCount), ...shelves.map(({ id, count }) => chip(id, MEMORY_TEXT.shelves[id], count))];
  return `<div class="chips" role="group" aria-label="${MEMORY_TEXT.shelfFilter}">${chips.join("")}</div>`;
}

const pinMark = (note) => (note.isPinned ? `<span class="memory-pin" role="img" aria-label="${MEMORY_TEXT.pinned}" title="${MEMORY_TEXT.pinned}">★</span> ` : "");
const sourceDot = (note) => `<span class="memory-dot" data-source="${esc(note.source)}" aria-hidden="true"></span>`;

function renderItem(note, words, openId) {
  return `<li><button type="button" class="browse-item" data-note-id="${esc(note.id)}"${note.id === openId ? ' aria-current="true"' : ""}>
      <span class="browse-item-head"><b>${sourceDot(note)}${pinMark(note)}${markedWords(note.title, words)}</b><span class="memory-when">${ago(note.updatedAt)}</span></span>
      <span class="browse-item-text">${markedWords(note.excerpt, words)}</span></button></li>`;
}

function emptyText({ total, words, shelf, projectKey }) {
  if (words.length > 0 || shelf) return MEMORY_TEXT.emptySearch;
  return total > 0 && projectKey ? MEMORY_TEXT.emptyProject : MEMORY_TEXT.empty;
}

// The map is only a picture; this list is the memory for the keyboard and for screen readers.
export function renderNoteList(index, openId = null) {
  if (index.found.length === 0) return `<p class="browse-empty">${emptyText(index)}</p>`;
  return index.groups.map(({ name, notes }) => `<section class="browse-group"><h3 class="browse-group-title">${esc(name)} <span class="chip-count">${notes.length}</span></h3><ul>${notes.map((note) => renderItem(note, index.words, openId)).join("")}</ul></section>`).join("");
}

export function memorySummary({ total, found, words, shelf, projectKey, projects }) {
  if (total === 0) return "";
  if (words.length > 0 || shelf || projectKey) return MEMORY_TEXT.foundCount(found.length, total);
  return MEMORY_TEXT.summary(total, projects.length);
}

function noteActions(note, isConfirmingForget) {
  if (isKeptByClaude(note)) return "";
  return `<button type="button" class="btn btn-sm btn-secondary" data-memory-edit>${MEMORY_TEXT.edit}</button>
      <button type="button" class="btn btn-sm btn-secondary" data-memory-pin aria-pressed="${note.isPinned}">${note.isPinned ? MEMORY_TEXT.unpin : MEMORY_TEXT.pin}</button>
      <button type="button" class="btn btn-sm ${isConfirmingForget ? "btn-danger" : "btn-ghost"}" data-memory-forget>${isConfirmingForget ? MEMORY_TEXT.confirmForget : MEMORY_TEXT.forget}</button>`;
}

function relatedList(title, notes) {
  if (notes.length === 0) return "";
  return `<section class="memory-related"><h4>${title}</h4><ul>${notes.map((note) => `<li><button type="button" class="memory-link" data-note-id="${esc(note.id)}">${esc(note.title)}</button></li>`).join("")}</ul></section>`;
}

const NO_RELATED = Object.freeze({ names: [], namedBy: [] });
const pageHead = (actions = "") => `<header class="memory-page-head">
    <button type="button" class="btn btn-sm btn-ghost memory-to-map" data-memory-map>${MEMORY_TEXT.backToMap}</button>
    <button type="button" class="btn btn-sm btn-ghost browse-back" data-memory-list-back>${MEMORY_TEXT.back}</button>
    <div class="memory-note-actions">${actions}</div>
  </header>`;

// [[Title]] in a note opens the note it names, when it exists.
export function renderNoteDetail(note, projectName, { isConfirmingForget = false, related = NO_RELATED, hasNote } = {}) {
  const tags = note.tags.length ? `<p class="memory-tags">${note.tags.map((tag) => `<span class="badge">#${esc(tag)}</span>`).join("")}</p>` : "";
  const facts = [esc(projectName), SOURCE_TEXT[note.source] ?? MEMORY_TEXT.byPerson, MEMORY_TEXT.kinds[note.kind], MEMORY_TEXT.updated(ago(note.updatedAt))].filter(Boolean);
  return `${pageHead(noteActions(note, isConfirmingForget))}
    <p class="pending-error" role="alert" hidden></p>
    <h3 class="memory-note-title" tabindex="-1">${pinMark(note)}${esc(note.title)}</h3>
    <p class="memory-note-meta">${sourceDot(note)}${facts.join(" · ")}</p>
    ${tags}
    <div class="doc-text md">${renderNoteMarkdown(note.text, { hasNote })}</div>
    ${relatedList(MEMORY_TEXT.names, related.names)}${relatedList(MEMORY_TEXT.namedBy, related.namedBy)}
    ${isKeptByClaude(note) ? `<p class="memory-claude-only">${MEMORY_TEXT.claudeOnly}</p>` : ""}`;
}

export function renderNoteForm({ note = null, projects, projectKey }) {
  const projectField = note
    ? ""
    : `<div class="field"><label for="memory-form-project">${MEMORY_TEXT.project}</label>
        <select class="input" id="memory-form-project" name="projectKey" required>${projects.map(({ key, name }) => `<option value="${esc(key)}"${key === projectKey ? " selected" : ""}>${esc(name)}</option>`).join("")}</select></div>`;
  return `<form class="memory-form" data-memory-form${note ? ` data-edited-note="${esc(note.id)}"` : ""}>
    <h3 class="memory-note-title">${note ? MEMORY_TEXT.formEdit : MEMORY_TEXT.formNew}</h3>
    ${projectField}
    <div class="field"><label for="memory-form-title">${MEMORY_TEXT.noteTitle}</label>
      <input class="input" id="memory-form-title" name="title" required maxlength="${NOTE_TITLE_LIMIT}" autocomplete="off" value="${esc(note?.title ?? "")}" aria-describedby="memory-form-title-help">
      <p class="field-help" id="memory-form-title-help">${MEMORY_TEXT.noteTitleHelp}</p></div>
    <div class="field"><label for="memory-form-text">${MEMORY_TEXT.noteText}</label>
      <textarea class="textarea" id="memory-form-text" name="text" rows="12" required maxlength="${NOTE_TEXT_LIMIT}" aria-describedby="memory-form-text-help">${esc(note?.text ?? "")}</textarea>
      <p class="field-help" id="memory-form-text-help">${MEMORY_TEXT.noteTextHelp}</p></div>
    <div class="field"><label for="memory-form-tags">${MEMORY_TEXT.tags}</label>
      <input class="input" id="memory-form-tags" name="tags" autocomplete="off" value="${esc(note?.tags.join(", ") ?? "")}" aria-describedby="memory-form-tags-help">
      <p class="field-help" id="memory-form-tags-help">${MEMORY_TEXT.tagsHelp}</p></div>
    <label class="memory-check"><input type="checkbox" name="isPinned"${note?.isPinned ? " checked" : ""}> ${MEMORY_TEXT.pinField}</label>
    <p class="pending-error" role="alert" hidden></p>
    <div class="memory-note-actions">
      <button type="button" class="btn btn-secondary" data-memory-cancel>${MEMORY_TEXT.cancel}</button>
      <button type="submit" class="btn btn-primary">${MEMORY_TEXT.save}</button>
    </div>
  </form>`;
}

export const renderLoadError = () => `<div class="browse-empty" role="alert"><p>${MEMORY_TEXT.errors.load}</p><button type="button" class="btn btn-sm btn-secondary" data-memory-retry>${MEMORY_TEXT.retry}</button></div>`;

export const renderNoProject = () => `${pageHead()}<p class="browse-empty">${MEMORY_TEXT.noProject}</p>`;
