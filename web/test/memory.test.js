import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createForceLayout, seededPositions } from "../scripts/domain/memory/force-layout.js";
import { MEMORY_EDGE, MEMORY_NODE, linkedTitlesOf, memoryGraphOf, neighborsOf, noteNodeId, projectNodeId } from "../scripts/domain/memory/memory-graph.js";
import { excerptOf, memoryIndex, relatedNotes } from "../scripts/domain/memory/memory-index.js";
import { filterProjects, memoryProjects, tagsFromField } from "../scripts/domain/memory/memory-notes.js";
import { createMemoryScreen } from "../scripts/app/memory-screen.js";
import { createDemoMemory } from "../scripts/infra/demo/demo-memory.js";
import { memorySummary, renderLoadError, renderNoteDetail, renderNoteForm, renderNoteList, renderProjectOptions, renderShelfFilters } from "../scripts/view/memory/memory-view.js";
import { noteMarkdownHtml } from "../scripts/view/memory/note-markdown.js";
import { renderIslandMemory } from "../scripts/view/sheet/island-sheet-view.js";
import { clickOn, fakeDialogOf } from "./support/fake-element.js";

const LOJA = "c:/projetos/loja";
const JOGO = "c:/projetos/jogo";
const note = (id, projectKey, title, extra = {}) => ({ id, projectKey, title, text: "", tags: [], isPinned: false, source: "agent", updatedAt: 1, ...extra });
const NOTES = [
  note("a", LOJA, "Deploy", { text: "Ver [[Banco]] e [[Nada]].", tags: ["ops"], isPinned: true }),
  note("b", LOJA, "Banco", { text: "Postgres 16", tags: ["ops"], source: "person" }),
  note("c", JOGO, "Física", { text: "Rapier", tags: ["ops"] }),
];

const listed = (filter) => memoryIndex({ notes: NOTES, projectNames: {} }, filter);

describe("memory graph", () => {
  it("hangs notes from their project, ties [[named]] notes in the same project and meets notes at their tags", () => {
    const graph = memoryGraphOf(NOTES, { [LOJA]: "loja-online" });
    const projects = graph.nodes.filter((node) => node.kind === MEMORY_NODE.PROJECT);
    assert.deepEqual(projects.map(({ label }) => label), ["loja-online", "jogo"]);
    assert.equal(graph.nodes.filter((node) => node.kind === MEMORY_NODE.TAG).length, 1);
    assert.deepEqual(graph.edges.filter((edge) => edge.kind === MEMORY_EDGE.MENTIONS), [{ from: noteNodeId("a"), to: noteNodeId("b"), kind: MEMORY_EDGE.MENTIONS }]);
    assert.deepEqual([...neighborsOf(graph, noteNodeId("b"))].sort(), [noteNodeId("a"), noteNodeId("b"), projectNodeId(LOJA), "tag:ops"].sort());
    assert.deepEqual(linkedTitlesOf("[[A]] [[A]] [[ B ]]"), ["A", "B"]);
  });
});

describe("force layout", () => {
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const settled = (graph) => {
    const layout = createForceLayout(graph);
    for (let step = 0; step < 600; step += 1) if (layout.isSettled(layout.step())) break;
    return layout;
  };

  it("opens the same memory in the same shape every time", () => {
    const graph = memoryGraphOf(NOTES);
    assert.deepEqual(seededPositions(graph), seededPositions(graph));
  });

  it("settles each note nearer its own project than the other one", () => {
    const layout = settled(memoryGraphOf(NOTES));
    const at = (id) => layout.positionOf(id);
    assert.ok(distance(at(noteNodeId("b")), at(projectNodeId(LOJA))) < distance(at(noteNodeId("b")), at(projectNodeId(JOGO))));
    assert.ok(distance(at(noteNodeId("c")), at(projectNodeId(JOGO))) < distance(at(noteNodeId("c")), at(projectNodeId(LOJA))));
  });

  it("keeps a held node where it is put and finds the node under a point", () => {
    const graph = memoryGraphOf(NOTES);
    const layout = createForceLayout(graph);
    layout.hold(noteNodeId("a"), 500, 500);
    layout.step();
    assert.deepEqual({ ...layout.positionOf(noteNodeId("a")), vx: 0, vy: 0 }.x, 500);
    assert.equal(layout.nodeAt(501, 499, () => 8).id, noteNodeId("a"));
    assert.equal(layout.nodeAt(9_000, 9_000, () => 8), null);
    const box = layout.bounds();
    assert.ok(box.maxX >= 500 && box.maxY >= 500);
  });

  it("keeps the places of nodes that were already there when a note joins", () => {
    const first = settled(memoryGraphOf(NOTES));
    const before = first.positionOf(noteNodeId("a"));
    const grown = createForceLayout(memoryGraphOf([...NOTES, note("d", LOJA, "Nova")]), first.positions());
    assert.deepEqual({ x: grown.positionOf(noteNodeId("a")).x, y: grown.positionOf(noteNodeId("a")).y }, { x: before.x, y: before.y });
  });
});

describe("memory notes on screen", () => {
  it("shows one project or all, only notes with every word searched, in title, text or tags", () => {
    const idsFor = (filter) => listed(filter).found.map(({ id }) => id);
    assert.deepEqual(idsFor({ projectKey: LOJA }), ["a", "b"]);
    assert.deepEqual(idsFor({ query: "postgres" }), ["b"]);
    assert.deepEqual(idsFor({ query: "ops rapier" }), ["c"]);
    assert.deepEqual(idsFor({ query: "fisica" }), ["c"]);
    assert.equal(idsFor({}).length, 3);
  });

  it("groups them by project and counts each shelf, whatever shelf is chosen", () => {
    const kept = [...NOTES, note("k", LOJA, "Regra", { source: "claude", kind: "feedback" }), note("o", LOJA, "Solta", { source: "claude", kind: null })];
    const index = memoryIndex({ notes: kept, projectNames: { [LOJA]: "loja-online" } }, { shelf: "feedback" });
    assert.deepEqual(index.groups.map(({ name, notes }) => [name, notes.map(({ id }) => id)]), [["loja-online", ["k"]]]);
    assert.deepEqual(index.shelves, [{ id: "office", count: 3 }, { id: "feedback", count: 1 }, { id: "other", count: 1 }]);
    assert.equal(memorySummary(index), "1 de 5 notas");
    assert.match(renderShelfFilters(index), /data-shelf="feedback" aria-pressed="true">Como trabalhar <span class="chip-count">1/);
    assert.equal(memorySummary(listed()), "3 notas em 2 projetos");
    assert.equal(renderShelfFilters(listed()), "");
  });

  it("shows the line that was found without its markdown marks, or the first one", () => {
    const text = "# Banco\n\n- **Versão** 16\n- usa [[Deploy]]";
    assert.equal(excerptOf(text, ["versao"]), "Versão 16");
    assert.equal(excerptOf(text, []), "Banco");
    assert.equal(excerptOf("**Por quê:** sim", []), "Por quê: sim");
    assert.equal(excerptOf("x".repeat(400), []).length, 161);
    assert.match(excerptOf(`${"antes ".repeat(60)}docker compose`, ["docker"]), /^….*docker compose$/);
  });

  it("knows the notes one names and the ones that name it, in the same project only", () => {
    const notes = [...NOTES, note("d", JOGO, "Deploy", { text: "[[Banco]]" })];
    const idsOf = ({ names, namedBy }) => [names.map(({ id }) => id), namedBy.map(({ id }) => id)];
    assert.deepEqual(idsOf(relatedNotes(notes, notes[0])), [["b"], []]);
    assert.deepEqual(idsOf(relatedNotes(notes, notes[1])), [[], ["a"]]);
  });

  it("keeps the project asked for in the filter even while it has no notes", () => {
    const withNotes = memoryProjects(NOTES);
    assert.equal(filterProjects(withNotes, [], LOJA), withNotes);
    assert.deepEqual(filterProjects(withNotes, [{ key: "c:/novo", name: "novo" }], "c:/novo").at(-1), { key: "c:/novo", name: "novo", count: 0 });
    assert.match(renderNoteList(listed({ projectKey: "c:/novo" })), /Este projeto ainda não tem notas/);
  });

  it("lists the projects with notes by name and count, and reads the tags typed in the form", () => {
    assert.deepEqual(memoryProjects(NOTES, { [LOJA]: "loja-online" }), [{ key: JOGO, name: "jogo", count: 1 }, { key: LOJA, name: "loja-online", count: 2 }]);
    assert.deepEqual(tagsFromField(" deploy, #banco  cdn,,"), ["deploy", "banco", "cdn"]);
  });
});

describe("memory views", () => {
  it("escapes what a note says and turns [[links]] into buttons", () => {
    const html = renderNoteDetail(note("x", LOJA, "<b>t</b>", { text: "veja [[A <i>]] e <script>", tags: ["x<y"] }), "loja <1>");
    assert.ok(!html.includes("<script>") && !html.includes("<b>t</b>") && !html.includes("<i>"));
    assert.ok(html.includes('data-note-link="A &lt;i&gt;"'));
    assert.ok(html.includes("loja &lt;1&gt;"));
  });

  it("asks to confirm before forgetting, and the list marks who wrote each note, the words found and the one open", () => {
    assert.match(renderNoteDetail(NOTES[0], "loja", { isConfirmingForget: true }), /Confirmar: esquecer esta nota/);
    const list = renderNoteList(listed({ query: "banco" }), "b");
    assert.match(list, /data-note-id="b" aria-current="true"/);
    assert.match(list, /data-source="person"[\s\S]*<mark>Banco<\/mark>/);
    assert.match(renderNoteList(listed({ query: "nada disso" })), /Nenhuma nota com esses filtros/);
    assert.match(renderNoteList(memoryIndex({ notes: [], projectNames: {} })), /Nenhuma nota ainda/);
  });

  it("shows a note of Claude Code with its kind and nothing to change it with", () => {
    const html = renderNoteDetail(note("k", LOJA, "Regra", { source: "claude", kind: "feedback", text: "x" }), "loja");
    assert.match(html, /lembrada pelo Claude Code · como trabalhar/);
    assert.match(html, /peça a um agente do projeto/);
    assert.doesNotMatch(html, /data-memory-(?:edit|pin|forget)/);
  });

  it("reads a note as markdown, with raw HTML as text and a link only to a note there is", () => {
    const html = noteMarkdownHtml("**Por quê:** <img src=x>\n\n- [[Banco]] e [[Nada]]\n- [x](javascript:alert(1))", (title) => title === "Banco");
    assert.match(html, /<strong>Por quê:<\/strong> &lt;img src=x&gt;/);
    assert.match(html, /<a data-note-link="Banco">Banco<\/a> e Nada/);
    assert.ok(!html.includes("javascript:"));
  });

  it("says that the memory could not be read instead of calling it empty", () => {
    assert.match(renderLoadError(), /Não deu para ler a memória[\s\S]*data-memory-retry/);
  });

  it("offers a project to a new note but keeps an edited note in its own", () => {
    assert.match(renderNoteForm({ projects: [{ key: LOJA, name: "loja" }], projectKey: LOJA }), /name="projectKey"/);
    assert.doesNotMatch(renderNoteForm({ note: NOTES[0], projects: [], projectKey: LOJA }), /name="projectKey"/);
    assert.match(renderProjectOptions([{ key: LOJA, name: "loja", count: 2 }], LOJA), /<option value="c:\/projetos\/loja" selected>loja \(2\)<\/option>/);
    assert.equal(renderIslandMemory(0), "Nenhuma nota ainda.");
  });
});

function openScreen(control) {
  const { dialog, parts } = fakeDialogOf((selector) => /data-memory-(\w+)/.exec(selector)[1]);
  const shown = [];
  const map = { start() {}, show: (graph) => shown.push(graph), select() {}, frameWhole() {}, stop() {} };
  return { screen: createMemoryScreen({ dialog, control, announce: () => {}, createMap: () => map }), parts, shown };
}

describe("memory screen", () => {
  const DATA = { notes: NOTES, projectNames: {} };

  it("opens on a project's notes, reads one beside the list and follows a link to another", async () => {
    const { screen, parts, shown } = openScreen({ loadMemory: async () => DATA });
    await screen.open({ projectKey: LOJA });
    assert.equal(parts.status.textContent, "2 de 3 notas");
    assert.equal(parts.page.hidden, true);
    assert.equal(shown.at(-1).nodes.filter(({ kind }) => kind === MEMORY_NODE.NOTE).length, 2);

    parts.list.handlers.click(clickOn("data-note-id", { noteId: "a" }));
    assert.equal(parts.page.hidden, false);
    assert.match(parts.page.innerHTML, /Deploy[\s\S]*Fala de[\s\S]*Banco/);
    parts.page.handlers.click(clickOn("data-note-link", { noteLink: "banco" }));
    assert.match(parts.page.innerHTML, /Postgres 16[\s\S]*Citada em[\s\S]*Deploy/);
    parts.page.handlers.click(clickOn("data-memory-map", {}));
    assert.equal(parts.page.hidden, true);
  });

  it("keeps what it had read when a later reading fails, and offers to try again when it never had anything", async () => {
    const answers = [async () => { throw new Error("offline"); }, async () => DATA, async () => { throw new Error("offline"); }];
    const { screen, parts } = openScreen({ loadMemory: () => answers.shift()() });
    await screen.open();
    assert.match(parts.list.innerHTML, /Não deu para ler a memória/);
    await screen.open();
    assert.match(parts.list.innerHTML, /data-note-id="a"/);
    await screen.open();
    assert.match(parts.list.innerHTML, /data-note-id="a"/);
  });
});

describe("demo memory", () => {
  it("saves, pins and forgets like the collector, moving the version", () => {
    const memory = createDemoMemory(1_000_000);
    const before = memory.view();
    const { note: saved } = memory.save("c:/projetos/orquestra", { title: "Nova", text: "Texto", tags: ["x"], isPinned: true });
    assert.equal(memory.view().version, before.version + 1);
    assert.equal(memory.save("c:/projetos/orquestra", { title: "", text: "x" }).error, "invalid");
    assert.equal(memory.forget(saved.id), true);
    assert.equal(memory.load().notes.some((item) => item.id === saved.id), false);
  });
});
