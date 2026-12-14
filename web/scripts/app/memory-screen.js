import { MEMORY_TEXT } from "../data/text/pt-br/memory.js";
import { createForceLayout } from "../domain/memory/force-layout.js";
import { MEMORY_NODE, memoryGraphOf, neighborsOf, noteNodeId } from "../domain/memory/memory-graph.js";
import { memoryProjects, tagsFromField, visibleNotes } from "../domain/memory/memory-notes.js";
import { drawMemoryGraph, memoryPalette, radiusOf, toWorld } from "../view/memory/memory-canvas.js";
import { renderNoProject, renderNoteDetail, renderNoteForm, renderNoteList, renderProjectOptions } from "../view/memory/memory-view.js";

const STEPS_PER_FRAME = 3;
const SETTLE_STEPS_WITHOUT_MOTION = 400;
const CLICK_SLOP_PX = 4;
const MIN_SCALE = 0.3;
const MAX_SCALE = 3;
const ZOOM_STEP = 1.12;
const FIT_MARGIN_PX = 80;
const FIT_MAX_SCALE = 1.8;
const SIDE = Object.freeze({ LIST: "list", NOTE: "note", FORM: "form" });

const sameTitle = (a, b) => a.localeCompare(b, undefined, { sensitivity: "base" }) === 0;

/**
 * The memory screen: every project's notes drawn as a brain on a canvas, with the same notes as a list beside it for the
 * keyboard, screen readers and phones. Clicking a note opens it; a project node filters by that project, a tag searches it.
 */
const NO_OFFICE_PROJECTS = () => [];

export function createMemoryScreen({ dialog, control, announce, officeProjects = NO_OFFICE_PROJECTS, reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)") }) {
  const canvas = dialog.querySelector("[data-memory-canvas]");
  const stage = canvas.parentElement;
  const side = dialog.querySelector("[data-memory-side]");
  const search = dialog.querySelector("[data-memory-search]");
  const projectSelect = dialog.querySelector("[data-memory-project]");
  const ctx = canvas.getContext("2d");

  let data = { notes: [], projectNames: {} };
  let filter = { projectKey: null, query: "" };
  let graph = { nodes: [], edges: [] };
  let layout = createForceLayout(graph);
  let camera = { x: 0, y: 0, scale: 1 };
  let size = { width: 0, height: 0 };
  let hoverId = null;
  let selectedNoteId = null;
  let sideMode = SIDE.LIST;
  let isConfirmingForget = false;
  let frame = null;
  let pointer = null;
  let shownVersion = -1;
  let palette = null;
  // The camera frames the whole brain as it settles, until the person pans or zooms; then it stays where they left it.
  let isFramedByHand = false;

  function frameAll() {
    const box = layout.bounds();
    if (!box || isFramedByHand || size.width === 0) return;
    const width = Math.max(box.maxX - box.minX, 1);
    const height = Math.max(box.maxY - box.minY, 1);
    const scale = Math.min(FIT_MAX_SCALE, Math.max(MIN_SCALE, Math.min((size.width - FIT_MARGIN_PX * 2) / width, (size.height - FIT_MARGIN_PX * 2) / height)));
    camera = { x: (box.minX + box.maxX) / 2, y: (box.minY + box.maxY) / 2, scale };
  }

  const projectNameOf = (key) => memoryProjects(data.notes, data.projectNames).find((project) => project.key === key)?.name ?? key;
  const noteOf = (id) => data.notes.find((note) => note.id === id) ?? null;
  const isOpen = () => dialog.open;

  function draw() {
    const near = hoverId ? neighborsOf(graph, hoverId) : null;
    const selectedId = selectedNoteId ? noteNodeId(selectedNoteId) : null;
    drawMemoryGraph(ctx, { graph, layout, camera, size, near, selectedId, palette });
  }

  function animate() {
    frame = null;
    if (!isOpen()) return;
    let speed = 0;
    for (let step = 0; step < STEPS_PER_FRAME; step += 1) speed = layout.step();
    if (!pointer) frameAll();
    draw();
    if (!layout.isSettled(speed) || pointer?.nodeId) frame = requestAnimationFrame(animate);
  }

  // With reduced motion the brain settles out of sight and appears already in place.
  function kick() {
    if (reducedMotion.matches) {
      for (let step = 0; step < SETTLE_STEPS_WITHOUT_MOTION; step += 1) if (layout.isSettled(layout.step())) break;
      frameAll();
      draw();
      return;
    }
    if (!frame) frame = requestAnimationFrame(animate);
  }

  function rebuild() {
    const notes = visibleNotes(data.notes, filter);
    graph = memoryGraphOf(notes, data.projectNames);
    layout = createForceLayout(graph, layout.positions());
    projectSelect.innerHTML = renderProjectOptions(memoryProjects(data.notes, data.projectNames), filter.projectKey);
    renderSide();
    kick();
  }

  function renderSide() {
    if (sideMode === SIDE.NOTE && noteOf(selectedNoteId)) {
      const note = noteOf(selectedNoteId);
      side.innerHTML = renderNoteDetail(note, projectNameOf(note.projectKey), { isConfirmingForget });
      return;
    }
    if (sideMode === SIDE.FORM) return;
    sideMode = SIDE.LIST;
    side.innerHTML = renderNoteList(visibleNotes(data.notes, filter), projectNameOf, { isFiltered: Boolean(filter.query || filter.projectKey) });
  }

  function showNote(noteId) {
    selectedNoteId = noteId;
    sideMode = SIDE.NOTE;
    isConfirmingForget = false;
    renderSide();
    side.querySelector(".memory-note-title")?.setAttribute("tabindex", "-1");
    side.querySelector(".memory-note-title")?.focus();
    const at = layout.positionOf(noteNodeId(noteId));
    if (at) camera = { ...camera, x: at.x, y: at.y };
    draw();
  }

  function showList() {
    sideMode = SIDE.LIST;
    selectedNoteId = null;
    renderSide();
    draw();
  }

  function showForm(note = null) {
    // Any island of the office can get a note, not only projects that already have one.
    const withNotes = memoryProjects(data.notes, data.projectNames);
    const islands = officeProjects().filter(({ key }) => !withNotes.some((project) => project.key === key));
    const choices = [...withNotes, ...islands];
    if (!note && choices.length === 0) {
      side.innerHTML = renderNoProject();
      return;
    }
    sideMode = SIDE.FORM;
    side.innerHTML = renderNoteForm({ note, projects: choices, projectKey: filter.projectKey ?? choices[0]?.key });
    side.querySelector("[name=title]").focus();
  }

  async function load() {
    try {
      data = await control.loadMemory();
    } catch {
      data = { notes: [], projectNames: {} };
    }
    if (sideMode === SIDE.NOTE && !noteOf(selectedNoteId)) showList();
    rebuild();
  }

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    size = { width: stage.clientWidth, height: stage.clientHeight };
    canvas.width = Math.round(size.width * ratio);
    canvas.height = Math.round(size.height * ratio);
    canvas.style.width = `${size.width}px`;
    canvas.style.height = `${size.height}px`;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    draw();
  }

  const pointOf = (event) => {
    const box = canvas.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top };
  };
  const nodeUnder = (screenPoint) => {
    const world = toWorld(screenPoint, camera, size);
    return layout.nodeAt(world.x, world.y, (node) => (radiusOf(node) + 4) / Math.min(camera.scale, 1));
  };

  function choose(node) {
    if (node.kind === MEMORY_NODE.NOTE) return showNote(node.noteId);
    if (node.kind === MEMORY_NODE.PROJECT) {
      filter = { ...filter, projectKey: filter.projectKey === node.projectKey ? null : node.projectKey };
      return rebuild();
    }
    search.value = node.label.replace(/^#/, "");
    filter = { ...filter, query: search.value };
    return rebuild();
  }

  canvas.addEventListener("pointerdown", (event) => {
    const at = pointOf(event);
    const node = nodeUnder(at);
    pointer = { start: at, last: at, nodeId: node?.id ?? null, node, hasMoved: false };
    canvas.setPointerCapture(event.pointerId);
    if (node) kick();
  });

  canvas.addEventListener("pointermove", (event) => {
    const at = pointOf(event);
    if (!pointer) {
      const id = nodeUnder(at)?.id ?? null;
      canvas.style.cursor = id ? "pointer" : "grab";
      if (id !== hoverId) {
        hoverId = id;
        draw();
      }
      return;
    }
    if (Math.hypot(at.x - pointer.start.x, at.y - pointer.start.y) > CLICK_SLOP_PX) pointer.hasMoved = true;
    if (pointer.nodeId) {
      const world = toWorld(at, camera, size);
      layout.hold(pointer.nodeId, world.x, world.y);
    } else {
      isFramedByHand = true;
      camera = { ...camera, x: camera.x - (at.x - pointer.last.x) / camera.scale, y: camera.y - (at.y - pointer.last.y) / camera.scale };
      draw();
    }
    pointer.last = at;
  });

  canvas.addEventListener("pointerup", () => {
    if (!pointer) return;
    if (pointer.nodeId) layout.release(pointer.nodeId);
    if (!pointer.hasMoved && pointer.node) choose(pointer.node);
    pointer = null;
    kick();
  });

  canvas.addEventListener("wheel", (event) => {
    event.preventDefault();
    isFramedByHand = true;
    const at = pointOf(event);
    const before = toWorld(at, camera, size);
    const scale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, camera.scale * (event.deltaY < 0 ? ZOOM_STEP : 1 / ZOOM_STEP)));
    camera = { ...camera, scale };
    const after = toWorld(at, camera, size);
    camera = { ...camera, x: camera.x + before.x - after.x, y: camera.y + before.y - after.y };
    draw();
  }, { passive: false });

  canvas.addEventListener("pointerleave", () => {
    if (hoverId && !pointer) {
      hoverId = null;
      draw();
    }
  });

  search.addEventListener("input", () => {
    filter = { ...filter, query: search.value };
    if (sideMode !== SIDE.FORM) sideMode = SIDE.LIST;
    rebuild();
  });

  projectSelect.addEventListener("change", () => {
    filter = { ...filter, projectKey: projectSelect.value || null };
    rebuild();
  });

  dialog.querySelector("[data-memory-new]").addEventListener("click", () => showForm());
  dialog.querySelector("[data-memory-close]").addEventListener("click", () => dialog.close());

  function showError(message) {
    const error = side.querySelector(".pending-error");
    if (!error) return;
    error.textContent = message;
    error.hidden = false;
  }

  async function saveNote(projectKey, note) {
    const saved = await control.saveNote(projectKey, note).catch(() => ({ error: "failed" }));
    if (saved.error) {
      showError(MEMORY_TEXT.errors[saved.error] ?? MEMORY_TEXT.errors.failed);
      return null;
    }
    announce(MEMORY_TEXT.saved(saved.note.title));
    await load();
    showNote(saved.note.id);
    return saved.note;
  }

  side.addEventListener("submit", (event) => {
    event.preventDefault();
    const form = event.target.closest("[data-memory-form]");
    const fields = new FormData(form);
    const existing = noteOf(form.dataset.noteId);
    const projectKey = existing?.projectKey ?? String(fields.get("projectKey") ?? "");
    saveNote(projectKey, {
      id: existing?.id ?? null, title: String(fields.get("title") ?? ""), text: String(fields.get("text") ?? ""),
      tags: tagsFromField(fields.get("tags")), isPinned: fields.get("isPinned") === "on",
    });
  });

  side.addEventListener("click", async (event) => {
    const item = event.target.closest("[data-note-id]");
    if (item && !item.closest("[data-memory-form]")) return showNote(item.dataset.noteId);
    const link = event.target.closest("[data-note-link]");
    const current = noteOf(selectedNoteId);
    if (link && current) {
      const target = data.notes.find((note) => note.projectKey === current.projectKey && sameTitle(note.title, link.dataset.noteLink));
      return target ? showNote(target.id) : undefined;
    }
    if (event.target.closest("[data-memory-back]") || event.target.closest("[data-memory-cancel]")) return selectedNoteId && sideMode === SIDE.FORM ? showNote(selectedNoteId) : showList();
    if (!current) return undefined;
    if (event.target.closest("[data-memory-edit]")) return showForm(current);
    if (event.target.closest("[data-memory-pin]")) return saveNote(current.projectKey, { ...current, isPinned: !current.isPinned });
    if (!event.target.closest("[data-memory-forget]")) return undefined;
    if (!isConfirmingForget) {
      isConfirmingForget = true;
      renderSide();
      return side.querySelector("[data-memory-forget]").focus();
    }
    if (!(await control.forgetNote(current.projectKey, current.id).catch(() => false))) return showError(MEMORY_TEXT.errors.failed);
    announce(MEMORY_TEXT.forgotten(current.title));
    await load();
    return showList();
  });

  new ResizeObserver(resize).observe(stage);
  dialog.addEventListener("close", () => {
    if (frame) cancelAnimationFrame(frame);
    frame = null;
  });

  return {
    async open({ projectKey = null } = {}) {
      filter = { projectKey, query: "" };
      search.value = "";
      sideMode = SIDE.LIST;
      selectedNoteId = null;
      camera = { x: 0, y: 0, scale: 1 };
      isFramedByHand = false;
      if (!dialog.open) dialog.showModal();
      palette = memoryPalette(dialog);
      resize();
      await load();
    },
    /** Notes saved elsewhere, by an agent or another page, show up while the screen is open, unless a note is being written. */
    update(memory) {
      const version = memory?.version ?? 0;
      if (version === shownVersion) return;
      shownVersion = version;
      if (isOpen() && sideMode !== SIDE.FORM) load();
    },
  };
}
