import { createForceLayout } from "../domain/memory/force-layout.js";
import { neighborsOf, noteNodeId } from "../domain/memory/memory-graph.js";
import { drawMemoryGraph, memoryPalette, radiusOf, toWorld } from "../view/memory/memory-canvas.js";

const STEPS_PER_FRAME = 3;
const SETTLE_STEPS_WITHOUT_MOTION = 400;
const CLICK_SLOP_PX = 4;
const MIN_SCALE = 0.2;
const MAX_SCALE = 3;
const ZOOM_STEP = 1.12;
const FIT_MARGIN_PX = 80;
const FIT_MAX_SCALE = 1.8;
const NODE_REACH_PX = 4;
const EMPTY_GRAPH = Object.freeze({ nodes: [], edges: [] });

const clampScale = (scale, max = MAX_SCALE) => Math.min(max, Math.max(MIN_SCALE, scale));

/** The memory drawn as a brain on a canvas, to drag, zoom and click. What a click means is the screen's to say. */
export function createMemoryMap({ canvas, isOpen, onChoose, reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)") }) {
  const stage = canvas.parentElement;
  const ctx = canvas.getContext("2d");
  let graph = EMPTY_GRAPH;
  let layout = createForceLayout(graph);
  let camera = { x: 0, y: 0, scale: 1 };
  let size = { width: 0, height: 0 };
  let hoverId = null;
  let selectedId = null;
  let frame = null;
  let pointer = null;
  let palette = null;
  // The camera frames the whole brain as it settles, until the person pans or zooms; then it stays where they left it.
  let isFramedByHand = false;

  function frameAll() {
    const box = layout.bounds();
    if (!box || isFramedByHand || size.width === 0) return;
    const width = Math.max(box.maxX - box.minX, 1);
    const height = Math.max(box.maxY - box.minY, 1);
    const scale = clampScale(Math.min((size.width - FIT_MARGIN_PX * 2) / width, (size.height - FIT_MARGIN_PX * 2) / height), FIT_MAX_SCALE);
    camera = { x: (box.minX + box.maxX) / 2, y: (box.minY + box.maxY) / 2, scale };
  }

  function draw() {
    if (!palette) return;
    drawMemoryGraph(ctx, { graph, layout, camera, size, near: hoverId ? neighborsOf(graph, hoverId) : null, selectedId, palette });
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

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    size = { width: stage.clientWidth, height: stage.clientHeight };
    canvas.width = Math.round(size.width * ratio);
    canvas.height = Math.round(size.height * ratio);
    canvas.style.width = `${size.width}px`;
    canvas.style.height = `${size.height}px`;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    frameAll();
    draw();
  }

  const pointOf = (event) => {
    const box = canvas.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top };
  };
  const nodeUnder = (screenPoint) => {
    const world = toWorld(screenPoint, camera, size);
    return layout.nodeAt(world.x, world.y, (node) => (radiusOf(node) + NODE_REACH_PX) / Math.min(camera.scale, 1));
  };

  function hover(id) {
    canvas.style.cursor = id ? "pointer" : "grab";
    if (id === hoverId) return;
    hoverId = id;
    draw();
  }

  function drag(at) {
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
    if (pointer) drag(at);
    else hover(nodeUnder(at)?.id ?? null);
  });
  canvas.addEventListener("pointerup", () => {
    if (!pointer) return;
    const { node, nodeId, hasMoved } = pointer;
    if (nodeId) layout.release(nodeId);
    pointer = null;
    if (!hasMoved && node) onChoose(node);
    kick();
  });
  canvas.addEventListener("pointerleave", () => {
    if (!pointer) hover(null);
  });
  canvas.addEventListener("wheel", (event) => {
    event.preventDefault();
    isFramedByHand = true;
    const at = pointOf(event);
    const before = toWorld(at, camera, size);
    camera = { ...camera, scale: clampScale(camera.scale * (event.deltaY < 0 ? ZOOM_STEP : 1 / ZOOM_STEP)) };
    const after = toWorld(at, camera, size);
    camera = { ...camera, x: camera.x + before.x - after.x, y: camera.y + before.y - after.y };
    draw();
  }, { passive: false });
  new ResizeObserver(resize).observe(stage);

  return {
    /** Framed whole again, as the screen opens. */
    start(themedElement) {
      isFramedByHand = false;
      hoverId = null;
      palette = memoryPalette(themedElement);
      resize();
    },
    show(nextGraph) {
      graph = nextGraph;
      layout = createForceLayout(graph, layout.positions());
      hoverId = null;
      kick();
    },
    /** Marks the note read on the map; the map moves to it only when it is one of the notes shown. */
    select(noteId) {
      selectedId = noteId ? noteNodeId(noteId) : null;
      draw();
    },
    frameWhole() {
      isFramedByHand = false;
      frameAll();
      draw();
    },
    stop() {
      if (frame) cancelAnimationFrame(frame);
      frame = null;
    },
  };
}
