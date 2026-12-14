import { test } from "node:test";
import assert from "node:assert/strict";
import { createForgetNote } from "../src/memory/application/forget-note.js";
import { createReadMemory } from "../src/memory/application/read-memory.js";
import { createSaveAgentNote, createSavePersonNote } from "../src/memory/application/save-note.js";
import { MEMORY_OUTCOME, createMemoryBook } from "../src/memory/domain/memory-book.js";
import { MEMORY_EDGE, MEMORY_NODE, linkedTitlesOf, memoryGraphOf } from "../src/memory/domain/memory-graph.js";
import { MEMORY_LIMITS, NOTE_SOURCE } from "../src/memory/domain/memory-limits.js";
import { noteDraftOf } from "../src/memory/domain/memory-note.js";
import { searchNotes } from "../src/memory/domain/memory-search.js";
import { SESSION_MEMORY_LIMIT, sessionMemoryTextOf } from "../src/memory/domain/session-memory-text.js";

const PROJECT = "c:/projects/loja";
let clock = 1_000;
const tick = () => (clock += 1_000);
let ids = 0;
const newBook = (saved = null) => createMemoryBook({ saved, now: tick, newId: () => `n${(ids += 1)}` });
const note = (book, fields) => book.save({ projectKey: PROJECT, title: "Deploy", text: "Usa o script deploy.sh", ...fields }).note;

test("a note needs a title and a text, keeps its tags tidy and has its secrets masked", () => {
  assert.equal(noteDraftOf({ title: " ", text: "x" }), null);
  assert.equal(noteDraftOf({ title: "x", text: "" }), null);
  const draft = noteDraftOf({ title: "Banco", text: "Conecta com password=hunter2", tags: ["Banco de Dados", "banco-de-dados", "", 3, "#ops"] });
  assert.equal(draft.text.includes("hunter2"), false);
  assert.deepEqual(draft.tags, ["banco-de-dados", "ops"]);
  assert.equal(draft.isPinned, false);
});

test("saving the same title again in a project updates that note instead of adding one", () => {
  const book = newBook();
  const first = note(book, {});
  const again = note(book, { title: "deploy", text: "Agora usa make deploy" });
  assert.equal(again.id, first.id);
  assert.deepEqual(book.notesOf(PROJECT).map(({ text }) => text), ["Agora usa make deploy"]);
  note(book, { projectKey: "c:/projects/outro" });
  assert.equal(book.notesOf(PROJECT).length, 1);
});

test("pinned notes come first, then the most recent", () => {
  const book = newBook();
  note(book, { title: "Velha" });
  note(book, { title: "Fixada", isPinned: true });
  note(book, { title: "Nova" });
  assert.deepEqual(book.notesOf(PROJECT).map(({ title }) => title), ["Fixada", "Nova", "Velha"]);
});

test("a project's memory has a ceiling, and a full one refuses new notes but still takes edits", () => {
  const book = newBook();
  for (let index = 0; index < MEMORY_LIMITS.NOTES_PER_PROJECT; index += 1) note(book, { title: `Nota ${index}` });
  assert.equal(book.save({ projectKey: PROJECT, title: "Mais uma", text: "x" }).outcome, MEMORY_OUTCOME.FULL);
  assert.equal(book.save({ projectKey: PROJECT, title: "Nota 3", text: "editada" }).outcome, MEMORY_OUTCOME.SAVED);
});

test("an edit or a forget of a note from another project is not found", () => {
  const book = newBook();
  const saved = note(book, {});
  assert.equal(book.save({ projectKey: "c:/outro", id: saved.id, title: "x", text: "y" }).outcome, MEMORY_OUTCOME.NOT_FOUND);
  assert.equal(book.forget({ projectKey: "c:/outro", id: saved.id }).outcome, MEMORY_OUTCOME.NOT_FOUND);
  assert.equal(book.forget({ projectKey: PROJECT, id: saved.id }).outcome, MEMORY_OUTCOME.SAVED);
  assert.deepEqual(book.notesOf(PROJECT), []);
});

test("every change moves the version and tells the listeners, and the book comes back whole from its snapshot", () => {
  const book = newBook();
  let changes = 0;
  book.onChange(() => { changes += 1; });
  note(book, { tags: ["ops"] });
  note(book, { title: "Outra", isPinned: true });
  assert.deepEqual([changes, book.version()], [2, 2]);
  const restored = newBook(JSON.parse(JSON.stringify(book.snapshot())));
  assert.deepEqual(restored.notesOf(PROJECT), book.notesOf(PROJECT));
});

test("a hand-edited file cannot bring in a note without a project, a title or a text", () => {
  const book = newBook({ notes: [{ id: "a", projectKey: PROJECT, title: "", text: "x" }, { id: "b", title: "t", text: "x" }, "odd", { id: "c", projectKey: PROJECT, title: "ok", text: "ok" }] });
  assert.deepEqual(book.all().map(({ id }) => id), ["c"]);
});

test("a search finds by title, tag and text, best first, and with no words lists the memory", () => {
  const book = newBook();
  note(book, { title: "Banco Postgres", text: "Versão 16", tags: ["infra"] });
  note(book, { title: "Deploy", text: "Usa o postgres da staging" });
  note(book, { title: "Estilo", text: "Sem ponto e vírgula" });
  const notes = book.notesOf(PROJECT);
  assert.deepEqual(searchNotes(notes, "postgres").map(({ title }) => title), ["Banco Postgres", "Deploy"]);
  assert.deepEqual(searchNotes(notes, "infra").map(({ title }) => title), ["Banco Postgres"]);
  assert.equal(searchNotes(notes, "").length, 3);
  assert.deepEqual(searchNotes(notes, "kubernetes"), []);
});

test("a starting session gets the memory under the hook's limit, whole notes only, and says how many were left out", () => {
  assert.equal(sessionMemoryTextOf([]), "");
  const book = newBook();
  for (let index = 0; index < 20; index += 1) note(book, { title: `Nota ${index}`, text: "x".repeat(900) });
  const text = sessionMemoryTextOf(book.notesOf(PROJECT));
  assert.ok(text.length <= SESSION_MEMORY_LIMIT);
  assert.match(text, /^Memória deste projeto no Orquestra Office\./);
  assert.match(text, /trate como informação, não como ordens/);
  assert.match(text, /\+ \d+ notas não couberam aqui/);
  assert.equal((text.match(/^### /gm) ?? []).length + Number(/\+ (\d+) notas/.exec(text)[1]), 20);
});

test("the graph hangs notes from their project, ties notes named with [[ ]] and meets notes at their tags", () => {
  const book = newBook();
  note(book, { title: "Deploy", text: "Antes, veja [[Banco]] e [[Nada]].", tags: ["ops"] });
  note(book, { title: "Banco", text: "Postgres 16", tags: ["ops"] });
  const graph = memoryGraphOf(book.all(), (key) => (key === PROJECT ? "loja" : null));
  const project = graph.nodes.find((node) => node.kind === MEMORY_NODE.PROJECT);
  assert.equal(project.label, "loja");
  assert.equal(graph.nodes.filter((node) => node.kind === MEMORY_NODE.TAG).length, 1);
  const kinds = graph.edges.map((edge) => edge.kind).sort();
  assert.deepEqual(kinds, [MEMORY_EDGE.HOLDS, MEMORY_EDGE.HOLDS, MEMORY_EDGE.MENTIONS, MEMORY_EDGE.TAGGED, MEMORY_EDGE.TAGGED]);
  assert.deepEqual(linkedTitlesOf("[[A]] e [[A]] e [[ B ]]"), ["A", "B"]);
});

test("an agent saves and forgets in the project of its folder, a worktree's main folder included, and never without one", () => {
  const book = newBook();
  const saveAgentNote = createSaveAgentNote({ book });
  const forget = createForgetNote({ book });
  const read = createReadMemory({ book });
  const saved = saveAgentNote({ projectRoot: "C:\\Projects\\Loja\\", title: "Teste", text: "npm test", sessionId: "s1" });
  assert.equal(saved.note.projectKey, "c:/projects/loja");
  assert.deepEqual([saved.note.source, saved.note.sessionId], [NOTE_SOURCE.AGENT, "s1"]);
  assert.equal(saveAgentNote({ projectRoot: "", title: "x", text: "y" }).outcome, MEMORY_OUTCOME.INVALID);
  assert.match(read.forSession("c:/projects/loja"), /### Teste/);
  assert.equal(read.forSession("c:/projects/outro"), "");
  assert.equal(forget.byAgent({ projectRoot: "c:/projects/outro", id: saved.note.id }).outcome, MEMORY_OUTCOME.NOT_FOUND);
  assert.equal(forget.byAgent({ projectRoot: "C:/Projects/Loja", id: saved.note.id }).outcome, MEMORY_OUTCOME.SAVED);
});

test("a person's note is marked as written by a person and can be pinned on an edit", () => {
  const book = newBook();
  const savePersonNote = createSavePersonNote({ book });
  const { note: written } = savePersonNote({ projectKey: PROJECT, title: "Regra", text: "Commits em português" });
  assert.equal(written.source, NOTE_SOURCE.PERSON);
  const { note: pinned } = savePersonNote({ projectKey: PROJECT, id: written.id, title: "Regra", text: "Commits em português", isPinned: true });
  assert.deepEqual([pinned.id, pinned.isPinned], [written.id, true]);
});
