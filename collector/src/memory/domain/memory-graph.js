// The memory as a graph, the way the memory screen draws it: each project is a hub, its notes hang from it, notes that name
// another with [[Title]] are tied to it, and notes that share a tag meet at that tag.
const WIKI_LINK = /\[\[([^\[\]\n]{1,120})\]\]/g;

export const MEMORY_NODE = Object.freeze({ PROJECT: "project", NOTE: "note", TAG: "tag" });
export const MEMORY_EDGE = Object.freeze({ HOLDS: "holds", MENTIONS: "mentions", TAGGED: "tagged" });

const titleKey = (projectKey, title) => `${projectKey}\n${title.trim().toLocaleLowerCase()}`;

export function linkedTitlesOf(text) {
  return [...new Set([...String(text ?? "").matchAll(WIKI_LINK)].map((match) => match[1].trim()).filter(Boolean))];
}

/** Nodes and edges for the given notes; a project gets its name when the office knows it. */
export function memoryGraphOf(notes, projectNameOf = () => null) {
  const nodes = new Map();
  const edges = [];
  const noteIdByTitle = new Map(notes.map((note) => [titleKey(note.projectKey, note.title), note.id]));

  const addNode = (node) => { if (!nodes.has(node.id)) nodes.set(node.id, node); };

  for (const note of notes) {
    const projectId = `project:${note.projectKey}`;
    addNode({ id: projectId, kind: MEMORY_NODE.PROJECT, projectKey: note.projectKey, label: projectNameOf(note.projectKey) ?? note.projectKey });
    addNode({ id: `note:${note.id}`, kind: MEMORY_NODE.NOTE, projectKey: note.projectKey, noteId: note.id, label: note.title, isPinned: note.isPinned, source: note.source });
    edges.push({ from: projectId, to: `note:${note.id}`, kind: MEMORY_EDGE.HOLDS });
    for (const title of linkedTitlesOf(note.text)) {
      const target = noteIdByTitle.get(titleKey(note.projectKey, title));
      if (target && target !== note.id) edges.push({ from: `note:${note.id}`, to: `note:${target}`, kind: MEMORY_EDGE.MENTIONS });
    }
    for (const tag of note.tags) {
      addNode({ id: `tag:${tag}`, kind: MEMORY_NODE.TAG, label: `#${tag}` });
      edges.push({ from: `note:${note.id}`, to: `tag:${tag}`, kind: MEMORY_EDGE.TAGGED });
    }
  }
  return { nodes: [...nodes.values()], edges };
}
