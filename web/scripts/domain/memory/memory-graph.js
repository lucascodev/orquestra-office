// The memory as the memory screen draws it, like a brain: each project is a hub, its notes hang from it, notes that name
// another with [[Title]] are tied to it, and notes that share a tag meet at that tag.
const WIKI_LINK = /\[\[([^[\]\n]{1,120})\]\]/g;

export const MEMORY_NODE = Object.freeze({ PROJECT: "project", NOTE: "note", TAG: "tag" });
export const MEMORY_EDGE = Object.freeze({ HOLDS: "holds", MENTIONS: "mentions", TAGGED: "tagged" });

const titleKey = (projectKey, title) => `${projectKey}\n${title.trim().toLocaleLowerCase()}`;
const lastFolderOf = (projectKey) => projectKey.split("/").filter(Boolean).at(-1) ?? projectKey;

export function linkedTitlesOf(text) {
  return [...new Set([...String(text ?? "").matchAll(WIKI_LINK)].map((match) => match[1].trim()).filter(Boolean))];
}

export const projectNodeId = (projectKey) => `project:${projectKey}`;
export const noteNodeId = (noteId) => `note:${noteId}`;

/** Nodes and edges for the notes shown; a project is named as the office names its island, or by its folder. */
export function memoryGraphOf(notes, projectNames = {}) {
  const nodes = new Map();
  const edges = [];
  const noteIdByTitle = new Map(notes.map((note) => [titleKey(note.projectKey, note.title), note.id]));
  const addNode = (node) => { if (!nodes.has(node.id)) nodes.set(node.id, node); };

  for (const note of notes) {
    const projectId = projectNodeId(note.projectKey);
    const projectName = (Object.hasOwn(projectNames, note.projectKey) && projectNames[note.projectKey]) || lastFolderOf(note.projectKey);
    addNode({ id: projectId, kind: MEMORY_NODE.PROJECT, projectKey: note.projectKey, label: projectName });
    addNode({ id: noteNodeId(note.id), kind: MEMORY_NODE.NOTE, projectKey: note.projectKey, noteId: note.id, label: note.title, isPinned: note.isPinned, source: note.source });
    edges.push({ from: projectId, to: noteNodeId(note.id), kind: MEMORY_EDGE.HOLDS });
    for (const title of linkedTitlesOf(note.text)) {
      const target = noteIdByTitle.get(titleKey(note.projectKey, title));
      if (target && target !== note.id) edges.push({ from: noteNodeId(note.id), to: noteNodeId(target), kind: MEMORY_EDGE.MENTIONS });
    }
    for (const tag of note.tags) {
      addNode({ id: `tag:${tag}`, kind: MEMORY_NODE.TAG, label: `#${tag}` });
      edges.push({ from: noteNodeId(note.id), to: `tag:${tag}`, kind: MEMORY_EDGE.TAGGED });
    }
  }
  return { nodes: [...nodes.values()], edges };
}

/** The ids tied to a node, to light its neighborhood when the pointer is over it. */
export function neighborsOf(graph, nodeId) {
  const near = new Set([nodeId]);
  for (const edge of graph.edges) {
    if (edge.from === nodeId) near.add(edge.to);
    if (edge.to === nodeId) near.add(edge.from);
  }
  return near;
}
