import { MEMORY_EDGE, MEMORY_NODE } from "../../domain/memory/memory-graph.js";

export const NODE_RADIUS = Object.freeze({ [MEMORY_NODE.PROJECT]: 16, [MEMORY_NODE.NOTE]: 7, [MEMORY_NODE.TAG]: 5 });
const LABEL_FONT = "11px \"Segoe UI\", system-ui, sans-serif";
const PROJECT_FONT = "600 12px \"Segoe UI\", system-ui, sans-serif";
const NOTE_LABELS_FROM_SCALE = 0.9;
const TAG_LABELS_FROM_SCALE = 1.3;
const DIMMED = 0.18;
const LABEL_LIMIT = 28;

export const radiusOf = (node) => NODE_RADIUS[node.kind] ?? NODE_RADIUS[MEMORY_NODE.NOTE];

/** The design tokens the canvas paints with, read from the page so the brain follows the theme. */
export function memoryPalette(element) {
  const style = getComputedStyle(element);
  const token = (name) => style.getPropertyValue(name).trim();
  return {
    project: token("--accent"), agentNote: token("--info"), personNote: token("--success"), claudeNote: token("--text"), pinned: token("--warning"),
    tag: token("--muted"), edge: token("--border-strong"), mention: token("--accent"), text: token("--text"), halo: token("--bg-canvas"),
  };
}

export const toScreen = (point, camera, size) => ({ x: (point.x - camera.x) * camera.scale + size.width / 2, y: (point.y - camera.y) * camera.scale + size.height / 2 });
export const toWorld = (point, camera, size) => ({ x: (point.x - size.width / 2) / camera.scale + camera.x, y: (point.y - size.height / 2) / camera.scale + camera.y });

const NOTE_COLOR = Object.freeze({ agent: "agentNote", person: "personNote", claude: "claudeNote" });

const fillOf = (node, palette) => {
  if (node.kind === MEMORY_NODE.PROJECT) return palette.project;
  if (node.kind === MEMORY_NODE.TAG) return palette.tag;
  return palette[NOTE_COLOR[node.source] ?? NOTE_COLOR.person];
};

const shortLabel = (label) => (label.length > LABEL_LIMIT ? `${label.slice(0, LABEL_LIMIT - 1)}…` : label);

function drawEdges(ctx, { graph, layout, camera, size, near, palette }) {
  for (const edge of graph.edges) {
    const from = toScreen(layout.positionOf(edge.from), camera, size);
    const to = toScreen(layout.positionOf(edge.to), camera, size);
    ctx.globalAlpha = near && !(near.has(edge.from) && near.has(edge.to)) ? DIMMED : 1;
    ctx.strokeStyle = edge.kind === MEMORY_EDGE.MENTIONS ? palette.mention : palette.edge;
    ctx.lineWidth = edge.kind === MEMORY_EDGE.MENTIONS ? 1.6 : 1;
    ctx.setLineDash(edge.kind === MEMORY_EDGE.TAGGED ? [3, 4] : []);
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    ctx.stroke();
  }
  ctx.setLineDash([]);
}

function isLabelShown(node, { camera, near, selectedId }) {
  if (node.kind === MEMORY_NODE.PROJECT || node.id === selectedId || near?.has(node.id)) return true;
  return camera.scale >= (node.kind === MEMORY_NODE.TAG ? TAG_LABELS_FROM_SCALE : NOTE_LABELS_FROM_SCALE);
}

function drawNodes(ctx, { graph, layout, camera, size, near, selectedId, palette }) {
  for (const node of graph.nodes) {
    const at = toScreen(layout.positionOf(node.id), camera, size);
    const radius = radiusOf(node) * Math.min(Math.max(camera.scale, 0.6), 1.6);
    ctx.globalAlpha = near && !near.has(node.id) ? DIMMED : 1;
    ctx.fillStyle = fillOf(node, palette);
    ctx.beginPath();
    ctx.arc(at.x, at.y, radius, 0, Math.PI * 2);
    ctx.fill();
    if (node.isPinned || node.id === selectedId) {
      ctx.strokeStyle = node.id === selectedId ? palette.text : palette.pinned;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(at.x, at.y, radius + 3, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (!isLabelShown(node, { camera, near, selectedId })) continue;
    ctx.font = node.kind === MEMORY_NODE.PROJECT ? PROJECT_FONT : LABEL_FONT;
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.lineWidth = 3;
    ctx.strokeStyle = palette.halo;
    ctx.fillStyle = palette.text;
    const label = shortLabel(node.label);
    ctx.strokeText(label, at.x, at.y + radius + 4);
    ctx.fillText(label, at.x, at.y + radius + 4);
  }
  ctx.globalAlpha = 1;
}

/** One frame of the brain: edges under nodes, the neighborhood of the focused node lit and the rest dimmed. */
export function drawMemoryGraph(ctx, scene) {
  ctx.clearRect(0, 0, scene.size.width, scene.size.height);
  if (scene.graph.nodes.length === 0) return;
  drawEdges(ctx, scene);
  drawNodes(ctx, scene);
}
