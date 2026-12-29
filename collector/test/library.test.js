import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createOffice } from "../src/composition.js";
import { createReadLibrary } from "../src/library/application/read-library.js";
import { createRecordDocs } from "../src/library/application/record-docs.js";
import { searchDocs } from "../src/library/domain/doc-search.js";
import { createLibraryBook } from "../src/library/domain/library-book.js";
import { LIBRARY_LIMITS, libraryDocsFrom } from "../src/library/domain/library-docs.js";
import { createLibraryFile } from "../src/library/infra/library-file.js";
import { postActivity } from "./support/hook-client.js";
import { listenOnFetchablePort } from "./support/listen-on-fetchable-port.js";
import { processWideSecretFile } from "./support/office-secret.js";
import { pairBrowser } from "./support/panel-client.js";

const ROOT = "C:\\projects\\loja";
const KEY = "c:/projects/loja";
const GAME_KEY = "c:/projects/jogo";
const NOW = 1_800_000_000_000;

const readme = { path: "README.md", text: "# Loja\n\nVende coisas.\n", isTruncated: false };
const guide = { path: "docs/guia.md", text: "---\nowner: ana\n---\n# Guia da **loja**\n\nComo usar.\n", isTruncated: false };

test("titles each document by its first heading, or by its file name", () => {
  const titled = (path, text) => libraryDocsFrom([{ path, text }])[0].title;
  assert.equal(titled("README.md", readme.text), "Loja");
  assert.equal(titled("docs/guia.md", guide.text), "Guia da loja");
  assert.equal(titled("README.md", "<h1 align=\"center\">Loja Online</h1>\n\n## Uso"), "Loja Online");
  assert.equal(titled("docs/deploy.mdx", "Sem título nenhum."), "deploy");
});

test("masks secrets, cuts long text, and drops what is not a document of the project", () => {
  const docs = libraryDocsFrom([
    { path: "docs/deploy.md", text: "Use `API_TOKEN=abc123secret` aqui." },
    { path: "docs/longo.md", text: "a".repeat(LIBRARY_LIMITS.TEXT + 10) },
    { path: "docs/cortado.md", text: "começo", isTruncated: true },
    { path: "../outro/README.md", text: "fora" }, { path: "docs/.env", text: "X=1" }, { path: "docs/vazio.md", text: "  \n" },
    { path: "docs/numero.md", text: 7 }, { path: 7, text: "x" }, null, "README.md",
  ]);
  assert.deepEqual(docs.map(({ path, isTruncated }) => [path, isTruncated]), [["docs/deploy.md", false], ["docs/longo.md", true], ["docs/cortado.md", true]]);
  assert.ok(!docs[0].text.includes("abc123secret"));
  assert.equal(docs[1].text.length, LIBRARY_LIMITS.TEXT);
  assert.deepEqual(libraryDocsFrom("not a list"), []);
});

function libraryWith(rooms, options) {
  const book = createLibraryBook(options);
  let clock = NOW;
  const record = createRecordDocs({ book, isOpenRoom: (key) => rooms.has(key), now: () => (clock += 1) });
  return { book, record, read: createReadLibrary({ book, projectNameOf: (key) => rooms.get(key) ?? null }) };
}

test("lists each project's documents without their text, and hands one over when asked", () => {
  const { book, record, read } = libraryWith(new Map([[KEY, "loja"]]));
  record({ projectRoot: ROOT, docs: [readme, guide] });

  assert.deepEqual(read.shelves(), { projects: [{ key: KEY, updatedAt: NOW + 1, name: "loja", docs: [{ path: "README.md", title: "Loja" }, { path: "docs/guia.md", title: "Guia da loja" }] }] });
  assert.equal(read.doc(KEY, "docs/guia.md").text, guide.text);
  assert.equal(read.doc(KEY, "docs/nada.md"), null);
  assert.equal(read.doc("c:/projects/other", "README.md"), null);
  assert.deepEqual(book.counts(), { [KEY]: 2 });
});

test("searches inside the text, whatever the accents, and shows the line that has the most of the words", () => {
  const docs = [
    { path: "docs/pagamento.md", title: "Cobrança", text: "Introdução ao cartão.\n\nO estorno do cartão leva dois dias.\n" },
    { path: "docs/longo.md", title: "Longo", text: `${"a ".repeat(100)}estorno ${"b ".repeat(200)}` },
    { path: "README.md", title: "Loja", text: "Vende coisas." },
  ];
  assert.deepEqual(searchDocs(docs, "CARTAO estorno"), [{ path: "docs/pagamento.md", excerpt: "O estorno do cartão leva dois dias." }]);
  const [, cut] = searchDocs(docs, "estorno");
  assert.ok(cut.excerpt.startsWith("…") && cut.excerpt.endsWith("…") && cut.excerpt.includes("estorno") && cut.excerpt.length < 200);
  assert.deepEqual(searchDocs(docs, "cobranca"), [{ path: "docs/pagamento.md", excerpt: "" }]);
  assert.deepEqual(searchDocs(docs, "  "), []);
});

test("searches only an open room's documents", () => {
  const rooms = new Map([[KEY, "loja"]]);
  const { record, read } = libraryWith(rooms);
  record({ projectRoot: ROOT, docs: [readme, guide] });
  assert.deepEqual(read.search(KEY, "vende"), { hits: [{ path: "README.md", excerpt: "Vende coisas." }] });
  rooms.delete(KEY);
  assert.deepEqual(read.search(KEY, "vende"), { hits: [] });
});

test("a new report replaces the old one, a closed room loses its shelf, and a report without a folder or a list is ignored", () => {
  const rooms = new Map([[KEY, "loja"], [GAME_KEY, "jogo"]]);
  const { book, record } = libraryWith(rooms);
  record({ projectRoot: ROOT, docs: [readme, guide] });
  record({ projectRoot: ROOT, docs: [readme] });
  record({ projectRoot: " ", docs: [readme] });
  record({ projectRoot: ROOT, docs: null });
  assert.deepEqual(book.counts(), { [KEY]: 1 });

  rooms.delete(KEY);
  record({ projectRoot: "C:\\projects\\jogo", docs: [readme] });
  assert.deepEqual(book.counts(), { [GAME_KEY]: 1 });
});

test("past the total size the project heard from longest ago gives way", () => {
  const { book, record } = libraryWith(new Map([[KEY, "loja"], [GAME_KEY, "jogo"]]), { totalTextLimit: 50 });
  record({ projectRoot: ROOT, docs: [{ path: "a.md", text: "x".repeat(40) }] });
  record({ projectRoot: "C:\\projects\\jogo", docs: [{ path: "b.md", text: "x".repeat(40) }] });
  assert.deepEqual(book.counts(), { [GAME_KEY]: 1 });
});

test("what was saved comes back, and a file someone edited is read through the same rules", (t) => {
  const dataDir = mkdtempSync(join(tmpdir(), "office-library-"));
  t.after(() => rmSync(dataDir, { recursive: true, force: true }));
  const file = createLibraryFile(dataDir);
  const { book, record } = libraryWith(new Map([[KEY, "loja"]]));
  record({ projectRoot: ROOT, docs: [readme, guide] });
  file.saveNow(book.snapshot());

  assert.deepEqual(createLibraryBook({ saved: file.load() }).snapshot(), book.snapshot());
  assert.deepEqual(createLibraryBook({ saved: { projects: { [KEY]: { updatedAt: "soon", docs: [{ path: "../x.md", text: "x" }] } } } }).snapshot(), { projects: { [KEY]: { updatedAt: 0, docs: [] } } });
});

test("the hook's report reaches the paired page, and neither side works without its credential", async () => {
  const { server } = createOffice({ webDir: "/nonexistent", secretFile: processWideSecretFile() });
  const base = await listenOnFetchablePort(server);
  try {
    const { cookie } = await pairBrowser(base);
    const get = (path) => fetch(`${base}${path}`, { headers: { Cookie: cookie } });
    await postActivity(base, "/events/claude", { session_id: "s1", hook_event_name: "SessionStart", cwd: ROOT, office: { repoRoot: ROOT, team: [] } });
    assert.equal((await postActivity(base, "/events/library", { projectRoot: ROOT, docs: [readme] })).status, 200);

    assert.deepEqual((await (await get("/api/library")).json()).projects.map(({ name, docs }) => [name, docs]), [["loja", [{ path: "README.md", title: "Loja" }]]]);
    const state = await (await get("/api/state")).json();
    assert.deepEqual(state.library, { counts: { [KEY]: 1 } });
    assert.ok(!JSON.stringify(state).includes("Vende coisas"));
    const doc = `/api/library/doc?project=${encodeURIComponent(KEY)}&path=README.md`;
    assert.equal((await (await get(doc)).json()).text, readme.text);
    assert.equal((await get(`${doc}x`)).status, 404);
    const search = `/api/library/search?project=${encodeURIComponent(KEY)}&q=vende`;
    assert.deepEqual(await (await get(search)).json(), { hits: [{ path: "README.md", excerpt: "Vende coisas." }] });
    assert.equal((await fetch(`${base}${search}`)).status, 401);

    await fetch(`${base}/events/library`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ projectRoot: ROOT, docs: [] }) });
    assert.deepEqual((await (await get("/api/state")).json()).library.counts, { [KEY]: 1 });
    assert.equal((await fetch(`${base}/api/library`)).status, 401);
    assert.equal((await fetch(`${base}${doc}`)).status, 401);
  } finally { server.closeAllConnections(); server.close(); }
});
