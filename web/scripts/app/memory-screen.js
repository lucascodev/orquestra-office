import { MEMORY_TEXT } from "../data/text/pt-br/memory.js";
import { MEMORY_NODE, memoryGraphOf } from "../domain/memory/memory-graph.js";
import { memoryIndex, noteNamed, relatedNotes } from "../domain/memory/memory-index.js";
import { tagsFromField } from "../domain/memory/memory-notes.js";
import { memorySummary, renderLoadError, renderNoProject, renderNoteDetail, renderNoteForm, renderNoteList, renderProjectOptions, renderShelfFilters } from "../view/memory/memory-view.js";
import { listenForListKeys } from "./list-keys.js";
import { createMemoryMap } from "./memory-map.js";

const NO_OFFICE_PROJECTS = () => [];
const NO_DATA = Object.freeze({ notes: [], projectNames: {} });
const NO_FILTER = Object.freeze({ projectKey: null, query: "", shelf: null });
const NOTE = "[data-note-id]";
const PAGE = Object.freeze({ MAP: "map", NOTE: "note", FORM: "form" });
// On a narrow screen only one of the two sides fits.
const SIDE = Object.freeze({ LIST: "list", PAGE: "page" });

/**
 * The memory screen: the notes listed by project on one side and, on the other, the brain they form or the note being read
 * or written. A project on the map filters by that project, a tag searches it and a note opens.
 */
export function createMemoryScreen({ dialog, control, announce, officeProjects = NO_OFFICE_PROJECTS, createMap = createMemoryMap }) {
  const part = (name) => dialog.querySelector(`[data-memory-${name}]`);
  const [panes, list, page, projectSelect, search, filters, status] = ["panes", "list", "page", "project", "search", "filters", "status"].map(part);
  const map = createMap({ canvas: part("canvas"), isOpen: () => dialog.open, onChoose: chooseOnMap });

  let data = NO_DATA;
  let filter = NO_FILTER;
  let openNoteId = null;
  let pageMode = PAGE.MAP;
  let isConfirmingForget = false;
  let hasFailedToLoad = false;
  let shownVersion = -1;

  const noteOf = (id) => data.notes.find((note) => note.id === id) ?? null;
  const indexNow = () => memoryIndex(data, filter, officeProjects());

  function renderList(index = indexNow()) {
    const focusedId = list.querySelector(`${NOTE}:focus`)?.dataset.noteId;
    list.innerHTML = hasFailedToLoad ? renderLoadError() : renderNoteList(index, openNoteId);
    status.textContent = memorySummary(index);
    if (focusedId) [...list.querySelectorAll(NOTE)].find((item) => item.dataset.noteId === focusedId)?.focus();
  }

  function render() {
    const index = indexNow();
    projectSelect.innerHTML = renderProjectOptions(index.projects, filter.projectKey);
    filters.innerHTML = renderShelfFilters(index);
    renderList(index);
    map.show(memoryGraphOf(index.found, data.projectNames));
  }

  function applyFilter(changes) {
    filter = { ...filter, ...changes };
    render();
  }

  function setPage(mode, html = "") {
    pageMode = mode;
    page.hidden = mode === PAGE.MAP;
    page.innerHTML = html;
    panes.dataset.side = mode === PAGE.MAP ? SIDE.LIST : SIDE.PAGE;
    map.select(openNoteId);
  }

  function renderNote() {
    const note = noteOf(openNoteId);
    const projectName = memoryIndex(data).projects.find(({ key }) => key === note.projectKey).name;
    setPage(PAGE.NOTE, renderNoteDetail(note, projectName, {
      isConfirmingForget, related: relatedNotes(data.notes, note), hasNote: (title) => noteNamed(data.notes, note.projectKey, title) !== null,
    }));
  }

  function openNote(noteId) {
    openNoteId = noteId;
    isConfirmingForget = false;
    renderNote();
    renderList();
    page.scrollTop = 0;
    page.querySelector(".memory-note-title")?.focus();
  }

  function closePage() {
    const closedId = openNoteId;
    openNoteId = null;
    setPage(PAGE.MAP);
    renderList();
    const item = [...list.querySelectorAll(NOTE)].find(({ dataset }) => dataset.noteId === closedId);
    (item ?? search).focus();
  }

  function showForm(note = null) {
    // Any island of the office can get a note, not only projects that already have one.
    const { projects } = indexNow();
    const islands = officeProjects().filter(({ key }) => !projects.some((project) => project.key === key));
    const choices = [...projects, ...islands];
    if (!note && choices.length === 0) {
      setPage(PAGE.FORM, renderNoProject());
      return;
    }
    setPage(PAGE.FORM, renderNoteForm({ note, projects: choices, projectKey: filter.projectKey ?? choices[0]?.key }));
    page.querySelector("[name=title]")?.focus();
  }

  function chooseOnMap(node) {
    if (node.kind === MEMORY_NODE.NOTE) {
      openNote(node.noteId);
      return;
    }
    if (node.kind === MEMORY_NODE.PROJECT) {
      applyFilter({ projectKey: filter.projectKey === node.projectKey ? null : node.projectKey });
      return;
    }
    search.value = node.label.replace(/^#/, "");
    applyFilter({ query: search.value });
  }

  async function load() {
    try {
      data = await control.loadMemory();
      hasFailedToLoad = false;
    } catch {
      // What was read before stays on screen; only a screen with nothing to show says the reading failed.
      hasFailedToLoad = data.notes.length === 0;
    }
    render();
    if (pageMode !== PAGE.NOTE) return;
    if (noteOf(openNoteId)) renderNote();
    else closePage();
  }

  function showError(message) {
    const error = page.querySelector(".pending-error");
    if (!error) return;
    error.textContent = message;
    error.hidden = false;
  }

  async function saveNote(projectKey, note) {
    const saved = await control.saveNote(projectKey, note).catch(() => ({ error: "failed" }));
    if (saved.error) {
      showError(MEMORY_TEXT.errors[saved.error] ?? MEMORY_TEXT.errors.failed);
      return;
    }
    announce(MEMORY_TEXT.saved(saved.note.title));
    await load();
    if (noteOf(saved.note.id)) openNote(saved.note.id);
  }

  async function forgetNote(note) {
    if (!isConfirmingForget) {
      isConfirmingForget = true;
      renderNote();
      page.querySelector("[data-memory-forget]")?.focus();
      return;
    }
    if (!(await control.forgetNote(note.projectKey, note.id).catch(() => false))) {
      showError(MEMORY_TEXT.errors.failed);
      return;
    }
    announce(MEMORY_TEXT.forgotten(note.title));
    await load();
    if (openNoteId === note.id) closePage();
  }

  search.addEventListener("input", () => {
    if (pageMode !== PAGE.FORM) panes.dataset.side = SIDE.LIST;
    applyFilter({ query: search.value });
  });
  projectSelect.addEventListener("change", () => applyFilter({ projectKey: projectSelect.value || null }));
  filters.addEventListener("click", (event) => {
    const chip = event.target.closest("[data-shelf]");
    if (!chip) return;
    const shelf = chip.dataset.shelf || null;
    applyFilter({ shelf });
    filters.querySelector(`[data-shelf="${chip.dataset.shelf}"]`)?.focus();
  });
  list.addEventListener("click", (event) => {
    const item = event.target.closest(NOTE);
    if (item) openNote(item.dataset.noteId);
    else if (event.target.closest("[data-memory-retry]")) load();
  });
  listenForListKeys({ list, search, itemSelector: NOTE });

  page.addEventListener("submit", (event) => {
    event.preventDefault();
    const form = event.target.closest("[data-memory-form]");
    const fields = new FormData(form);
    const existing = noteOf(form.dataset.editedNote);
    saveNote(existing?.projectKey ?? String(fields.get("projectKey") ?? ""), {
      id: existing?.id ?? null, title: String(fields.get("title") ?? ""), text: String(fields.get("text") ?? ""),
      tags: tagsFromField(fields.get("tags")), isPinned: fields.get("isPinned") === "on",
    });
  });
  page.addEventListener("click", (event) => {
    const isOn = (selector) => event.target.closest(selector);
    const note = noteOf(openNoteId);
    if (isOn("[data-memory-map]") || isOn("[data-memory-list-back]")) closePage();
    else if (isOn("[data-memory-cancel]")) (note ? openNote(note.id) : closePage());
    else if (isOn(NOTE)) openNote(isOn(NOTE).dataset.noteId);
    else if (!note) return;
    else if (isOn("[data-note-link]")) {
      event.preventDefault();
      const target = noteNamed(data.notes, note.projectKey, isOn("[data-note-link]").dataset.noteLink);
      if (target) openNote(target.id);
    } else if (isOn("[data-memory-edit]")) showForm(note);
    else if (isOn("[data-memory-pin]")) saveNote(note.projectKey, { ...note, isPinned: !note.isPinned });
    else if (isOn("[data-memory-forget]")) forgetNote(note);
  });

  part("new").addEventListener("click", () => {
    openNoteId = null;
    showForm();
  });
  part("frame").addEventListener("click", () => map.frameWhole());
  part("close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("close", () => map.stop());

  return {
    async open({ projectKey = null } = {}) {
      filter = { ...NO_FILTER, projectKey };
      search.value = "";
      openNoteId = null;
      setPage(PAGE.MAP);
      if (!dialog.open) dialog.showModal();
      map.start(dialog);
      await load();
    },
    /** Notes saved elsewhere, by an agent or another page, show up while the screen is open. */
    update(memory) {
      const version = memory?.version ?? 0;
      if (version === shownVersion) return;
      shownVersion = version;
      if (dialog.open) load();
    },
  };
}
