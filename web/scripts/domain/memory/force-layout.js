import { MEMORY_EDGE, MEMORY_NODE } from "./memory-graph.js";

// The forces that arrange the brain: every node pushes the others away by its charge, edges pull their ends together like
// springs, and a faint pull to the middle keeps the projects on screen. Projects carry a strong charge, so they keep apart
// and each gathers its own notes around it; they weigh more, so their notes orbit them.
const REPULSION = 1_800;
const CENTER_PULL = 0.004;
const DAMPING = 0.82;
const MAX_STEP = 24;
const SPRING = { [MEMORY_EDGE.HOLDS]: { length: 75, strength: 0.08 }, [MEMORY_EDGE.MENTIONS]: { length: 70, strength: 0.04 }, [MEMORY_EDGE.TAGGED]: { length: 45, strength: 0.015 } };
const MASS = { [MEMORY_NODE.PROJECT]: 4, [MEMORY_NODE.NOTE]: 1, [MEMORY_NODE.TAG]: 0.6 };
const CHARGE = { [MEMORY_NODE.PROJECT]: 6, [MEMORY_NODE.NOTE]: 1, [MEMORY_NODE.TAG]: 0.7 };
const SETTLED_SPEED = 0.05;
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
const PROJECT_RING = 220;
const NOTE_RING = 60;

const spiral = (index, step) => ({ x: Math.cos(index * GOLDEN_ANGLE) * step * Math.sqrt(index + 1), y: Math.sin(index * GOLDEN_ANGLE) * step * Math.sqrt(index + 1) });

/**
 * Where each node starts, the same every time for the same memory: projects on a ring, each note on a small spiral around
 * its project, each tag amid the notes that carry it. Starting close to where it belongs, the brain settles into one
 * cluster per project instead of a tangle.
 */
export function seededPositions(graph) {
  const seeds = new Map();
  const projects = graph.nodes.filter((node) => node.kind === MEMORY_NODE.PROJECT);
  projects.forEach((node, index) => {
    const angle = (index / Math.max(projects.length, 1)) * Math.PI * 2;
    const ring = projects.length > 1 ? PROJECT_RING : 0;
    seeds.set(node.id, { x: Math.cos(angle) * ring, y: Math.sin(angle) * ring });
  });
  const notesPlaced = new Map();
  for (const node of graph.nodes.filter((candidate) => candidate.kind === MEMORY_NODE.NOTE)) {
    const hub = seeds.get(`project:${node.projectKey}`) ?? { x: 0, y: 0 };
    const index = notesPlaced.get(node.projectKey) ?? 0;
    notesPlaced.set(node.projectKey, index + 1);
    const offset = spiral(index, NOTE_RING / 2);
    seeds.set(node.id, { x: hub.x + offset.x + NOTE_RING * Math.sign(hub.x || 1) * 0.2, y: hub.y + offset.y });
  }
  graph.nodes.filter((node) => node.kind === MEMORY_NODE.TAG).forEach((node, index) => {
    const holders = graph.edges.filter((edge) => edge.to === node.id).map((edge) => seeds.get(edge.from)).filter(Boolean);
    const middle = holders.length
      ? { x: holders.reduce((sum, point) => sum + point.x, 0) / holders.length, y: holders.reduce((sum, point) => sum + point.y, 0) / holders.length }
      : spiral(index, 20);
    seeds.set(node.id, { x: middle.x + 12, y: middle.y + 12 });
  });
  return seeds;
}

/**
 * A layout that moves a step at a time. Positions carry over from an earlier layout by node id, so a new note joins the
 * brain without shaking the rest. A pinned node (being dragged) holds its place.
 */
export function createForceLayout(graph, previous = new Map()) {
  const seeds = seededPositions(graph);
  const points = new Map(graph.nodes.map((node) => {
    const before = previous.get(node.id);
    return [node.id, { ...(before ?? seeds.get(node.id)), vx: 0, vy: 0, mass: MASS[node.kind] ?? 1, charge: CHARGE[node.kind] ?? 1, isHeld: false }];
  }));
  const springs = graph.edges.filter((edge) => points.has(edge.from) && points.has(edge.to));

  function step() {
    const list = [...points.values()];
    for (let i = 0; i < list.length; i += 1) {
      for (let j = i + 1; j < list.length; j += 1) {
        const a = list[i];
        const b = list[j];
        const dx = a.x - b.x || 0.01;
        const dy = a.y - b.y || 0.01;
        const distanceSquared = Math.max(dx * dx + dy * dy, 25);
        const force = (REPULSION * a.charge * b.charge) / distanceSquared;
        const distance = Math.sqrt(distanceSquared);
        a.vx += (dx / distance) * force / a.mass;
        a.vy += (dy / distance) * force / a.mass;
        b.vx -= (dx / distance) * force / b.mass;
        b.vy -= (dy / distance) * force / b.mass;
      }
    }
    for (const edge of springs) {
      const a = points.get(edge.from);
      const b = points.get(edge.to);
      const { length, strength } = SPRING[edge.kind] ?? SPRING[MEMORY_EDGE.HOLDS];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const distance = Math.max(Math.hypot(dx, dy), 0.01);
      const pull = (distance - length) * strength;
      a.vx += (dx / distance) * pull / a.mass;
      a.vy += (dy / distance) * pull / a.mass;
      b.vx -= (dx / distance) * pull / b.mass;
      b.vy -= (dy / distance) * pull / b.mass;
    }
    let speed = 0;
    for (const point of points.values()) {
      if (point.isHeld) {
        point.vx = 0;
        point.vy = 0;
        continue;
      }
      point.vx = (point.vx - point.x * CENTER_PULL) * DAMPING;
      point.vy = (point.vy - point.y * CENTER_PULL) * DAMPING;
      const move = Math.hypot(point.vx, point.vy);
      const scale = move > MAX_STEP ? MAX_STEP / move : 1;
      point.x += point.vx * scale;
      point.y += point.vy * scale;
      speed = Math.max(speed, move);
    }
    return speed;
  }

  return {
    step,
    isSettled: (speed) => speed < SETTLED_SPEED,
    positionOf: (id) => points.get(id) ?? null,
    positions: () => new Map([...points].map(([id, { x, y }]) => [id, { x, y }])),
    /** The box around every node, to frame the whole brain; null with no node. */
    bounds() {
      if (points.size === 0) return null;
      const xs = [...points.values()].map((point) => point.x);
      const ys = [...points.values()].map((point) => point.y);
      return { minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) };
    },
    hold(id, x, y) {
      const point = points.get(id);
      if (!point) return;
      Object.assign(point, { x, y, vx: 0, vy: 0, isHeld: true });
    },
    release(id) {
      const point = points.get(id);
      if (point) point.isHeld = false;
    },
    /** The node under a point of the layout, nearest first, within its drawn radius. */
    nodeAt(x, y, radiusOf) {
      let found = null;
      let best = Infinity;
      for (const node of graph.nodes) {
        const point = points.get(node.id);
        const distance = Math.hypot(point.x - x, point.y - y);
        if (distance <= radiusOf(node) && distance < best) {
          found = node;
          best = distance;
        }
      }
      return found;
    },
  };
}
