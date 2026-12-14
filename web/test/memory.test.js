import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createForceLayout, seededPositions } from "../scripts/domain/memory/force-layout.js";
import { MEMORY_EDGE, MEMORY_NODE, linkedTitlesOf, memoryGraphOf, neighborsOf, noteNodeId, projectNodeId } from "../scripts/domain/memory/memory-graph.js";
import { memoryProjects, tagsFromField, visibleNotes } from "../scripts/domain/memory/memory-notes.js";
import { createDemoMemory } from "../scripts/infra/demo/demo-memory.js";
import { renderNoteDetail, renderNoteForm, renderNoteList, renderProjectOptions } from "../scripts/view/memory/memory-view.js";
import { renderAvailablePlugins, renderInstalledPlugins, renderUserSkills } from "../scripts/view/office/plugins-view.js";
import { renderIslandMemory } from "../scripts/view/sheet/island-sheet-view.js";

const LOJA = "c:/projetos/loja";
const JOGO = "c:/projetos/jogo";
const note = (id, projectKey, title, extra = {}) => ({ id, projectKey, title, text: "", tags: [], isPinned: false, source: "agent", updatedAt: 1, ...extra });
const NOTES = [
  note("a", LOJA, "Deploy", { text: "Ver [[Banco]] e [[Nada]].", tags: ["ops"], isPinned: true }),
  note("b", LOJA, "Banco", { text: "Postgres 16", tags: ["ops"], source: "person" }),
  note("c", JOGO, "Física", { text: "Rapier", tags: ["ops"] }),
];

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
    assert.deepEqual(visibleNotes(NOTES, { projectKey: LOJA }).map(({ id }) => id), ["a", "b"]);
    assert.deepEqual(visibleNotes(NOTES, { query: "postgres" }).map(({ id }) => id), ["b"]);
    assert.deepEqual(visibleNotes(NOTES, { query: "ops rapier" }).map(({ id }) => id), ["c"]);
    assert.equal(visibleNotes(NOTES).length, 3);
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

  it("asks to confirm before forgetting, and the list says who wrote each note", () => {
    assert.match(renderNoteDetail(NOTES[0], "loja", { isConfirmingForget: true }), /Confirmar: esquecer esta nota/);
    const list = renderNoteList(NOTES, () => "loja", { isFiltered: false });
    assert.match(list, /3 notas/);
    assert.match(list, /escrita por uma pessoa/);
    assert.match(renderNoteList([], () => "", { isFiltered: true }), /Nenhuma nota com essas palavras/);
  });

  it("offers a project to a new note but keeps an edited note in its own", () => {
    assert.match(renderNoteForm({ projects: [{ key: LOJA, name: "loja" }], projectKey: LOJA }), /name="projectKey"/);
    assert.doesNotMatch(renderNoteForm({ note: NOTES[0], projects: [], projectKey: LOJA }), /name="projectKey"/);
    assert.match(renderProjectOptions([{ key: LOJA, name: "loja", count: 2 }], LOJA), /<option value="c:\/projetos\/loja" selected>loja \(2\)<\/option>/);
    assert.equal(renderIslandMemory(0), "Nenhuma nota ainda.");
  });
});

describe("plugins views", () => {
  it("escape what the marketplaces say and offer Install only for what is not installed", () => {
    const html = renderAvailablePlugins([
      { id: "a@m", name: "<img>", description: "<script>", marketplace: "m", installCount: 1200, isInstalled: false },
      { id: "b@m", name: "b", description: "", marketplace: "m", installCount: 3, isInstalled: true },
    ]);
    assert.ok(!html.includes("<img>") && !html.includes("<script>"));
    assert.equal((html.match(/data-plugin-install=/g) ?? []).length, 1);
    assert.match(html, /1\.200 instalações/);
    assert.match(renderInstalledPlugins([{ id: "x@y", version: "1", isEnabled: false }]), /data-turn-on="true">Ligar/);
    assert.match(renderUserSkills([]), /Nenhuma skill/);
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
