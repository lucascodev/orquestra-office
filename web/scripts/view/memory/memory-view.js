import { MEMORY_TEXT } from "../../data/text/pt-br/memory.js";
import { esc } from "../shared/escape-html.js";
import { ago } from "../shared/format.js";

const NOTE_TITLE_LIMIT = 120;
const NOTE_TEXT_LIMIT = 4000;
const WIKI_LINK = /\[\[([^[\]\n]{1,120})\]\]/g;

export function renderProjectOptions(projects, selectedKey) {
  const all = `<option value=""${selectedKey ? "" : " selected"}>${MEMORY_TEXT.allProjects}</option>`;
  return all + projects.map(({ key, name, count }) => `<option value="${esc(key)}"${key === selectedKey ? " selected" : ""}>${esc(name)} (${count})</option>`).join("");
}

const sourceText = (note) => (note.source === "agent" ? MEMORY_TEXT.byAgent : MEMORY_TEXT.byPerson);

// The canvas is only a picture; this list is the memory for the keyboard and for screen readers, and the whole screen on a phone.
export function renderNoteList(notes, projectNameOf, { isFiltered }) {
  if (notes.length === 0) return `<p class="memory-empty">${isFiltered ? MEMORY_TEXT.emptySearch : MEMORY_TEXT.empty}</p>`;
  const items = notes.map((note) => `<li><button type="button" class="memory-item" data-note-id="${esc(note.id)}">
      <span class="memory-item-title">${note.isPinned ? `<span class="memory-pin" title="${MEMORY_TEXT.pinned}">★</span> ` : ""}${esc(note.title)}</span>
      <span class="memory-item-meta">${esc(projectNameOf(note.projectKey))} · ${sourceText(note)}</span>
    </button></li>`).join("");
  return `<h3 class="memory-side-title">${MEMORY_TEXT.notesCount(notes.length)}</h3><ul class="memory-list">${items}</ul>`;
}

// [[Title]] links in a note become buttons that open the note they name, when it exists.
function noteTextHtml(text) {
  let html = "";
  let last = 0;
  for (const match of text.matchAll(WIKI_LINK)) {
    html += esc(text.slice(last, match.index));
    html += `<button type="button" class="memory-link" data-note-link="${esc(match[1].trim())}">${esc(match[1])}</button>`;
    last = match.index + match[0].length;
  }
  return html + esc(text.slice(last));
}

export function renderNoteDetail(note, projectName, { isConfirmingForget = false } = {}) {
  const tags = note.tags.length ? `<p class="memory-tags">${note.tags.map((tag) => `<span class="badge">#${esc(tag)}</span>`).join("")}</p>` : "";
  return `<article class="memory-note" data-note="${esc(note.id)}">
    <button type="button" class="btn btn-sm btn-ghost memory-back" data-memory-back>← ${MEMORY_TEXT.back}</button>
    <h3 class="memory-note-title">${note.isPinned ? `<span class="memory-pin" title="${MEMORY_TEXT.pinned}">★</span> ` : ""}${esc(note.title)}</h3>
    <p class="memory-note-meta">${esc(projectName)} · ${sourceText(note)} · ${MEMORY_TEXT.updated(ago(note.updatedAt))}</p>
    ${tags}
    <div class="memory-note-text">${noteTextHtml(note.text)}</div>
    <div class="memory-note-actions">
      <button type="button" class="btn btn-sm btn-secondary" data-memory-edit>${MEMORY_TEXT.edit}</button>
      <button type="button" class="btn btn-sm btn-secondary" data-memory-pin aria-pressed="${note.isPinned}">${note.isPinned ? MEMORY_TEXT.unpin : MEMORY_TEXT.pin}</button>
      <button type="button" class="btn btn-sm ${isConfirmingForget ? "btn-danger" : "btn-ghost"}" data-memory-forget>${isConfirmingForget ? MEMORY_TEXT.confirmForget : MEMORY_TEXT.forget}</button>
    </div>
    <p class="pending-error" role="alert" hidden></p>
  </article>`;
}

export function renderNoteForm({ note = null, projects, projectKey }) {
  const projectField = note
    ? ""
    : `<div class="field"><label for="memory-form-project">${MEMORY_TEXT.project}</label>
        <select class="input" id="memory-form-project" name="projectKey" required>${projects.map(({ key, name }) => `<option value="${esc(key)}"${key === projectKey ? " selected" : ""}>${esc(name)}</option>`).join("")}</select></div>`;
  return `<form class="memory-form" data-memory-form${note ? ` data-note-id="${esc(note.id)}"` : ""}>
    <h3 class="memory-side-title">${note ? MEMORY_TEXT.formEdit : MEMORY_TEXT.formNew}</h3>
    ${projectField}
    <div class="field"><label for="memory-form-title">${MEMORY_TEXT.noteTitle}</label>
      <input class="input" id="memory-form-title" name="title" required maxlength="${NOTE_TITLE_LIMIT}" autocomplete="off" value="${esc(note?.title ?? "")}" aria-describedby="memory-form-title-help">
      <p class="field-help" id="memory-form-title-help">${MEMORY_TEXT.noteTitleHelp}</p></div>
    <div class="field"><label for="memory-form-text">${MEMORY_TEXT.noteText}</label>
      <textarea class="textarea" id="memory-form-text" name="text" rows="7" required maxlength="${NOTE_TEXT_LIMIT}" aria-describedby="memory-form-text-help">${esc(note?.text ?? "")}</textarea>
      <p class="field-help" id="memory-form-text-help">${MEMORY_TEXT.noteTextHelp}</p></div>
    <div class="field"><label for="memory-form-tags">${MEMORY_TEXT.tags}</label>
      <input class="input" id="memory-form-tags" name="tags" autocomplete="off" value="${esc(note?.tags.join(", ") ?? "")}" aria-describedby="memory-form-tags-help">
      <p class="field-help" id="memory-form-tags-help">${MEMORY_TEXT.tagsHelp}</p></div>
    <label class="memory-check"><input type="checkbox" name="isPinned"${note?.isPinned ? " checked" : ""}> ${MEMORY_TEXT.pinField}</label>
    <p class="pending-error" role="alert" hidden></p>
    <div class="memory-note-actions">
      <button type="button" class="btn btn-sm btn-secondary" data-memory-cancel>${MEMORY_TEXT.cancel}</button>
      <button type="submit" class="btn btn-sm btn-primary">${MEMORY_TEXT.save}</button>
    </div>
  </form>`;
}

export const renderNoProject = () => `<p class="memory-empty">${MEMORY_TEXT.noProject}</p>`;
