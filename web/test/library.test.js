import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createLibraryDialog } from "../scripts/app/library-dialog.js";
import { layoutHeadquarters } from "../scripts/domain/headquarters/headquarters-layout.js";
import { projectShelves } from "../scripts/domain/headquarters/project-shelves.js";
import { docLinkTarget, headingSlug } from "../scripts/domain/library/doc-links.js";
import { firstDocOf, libraryIndex } from "../scripts/domain/library/library-index.js";
import { readableMarkdown } from "../scripts/domain/library/readable-markdown.js";
import { matchingParts } from "../scripts/domain/office/word-match.js";
import { demoDoc, demoDocCounts, demoLibrary, searchDemoDocs } from "../scripts/infra/demo/demo-library.js";
import { docMarkdownHtml } from "../scripts/view/library/doc-markdown.js";
import { librarySummary, renderDoc, renderLibraryList, renderLibraryProjects, renderOutline } from "../scripts/view/library/library-view.js";
import { clickOn, fakeDialogOf } from "./support/fake-element.js";

const NOW = 1_800_000_000_000;
const SHOP = "c:/demo/loja";
const GAME = "c:/demo/jogo";
const doc = (path, title) => ({ path, title });
const LIBRARY = {
  projects: [
    { key: SHOP, name: "loja", updatedAt: NOW, docs: [doc("docs/deploy.md", "Como publicar"), doc("CHANGELOG.md", "Mudanças"), doc("README.md", "Loja"), doc("docs/adr/10.md", "Dez"), doc("docs/adr/2.md", "Dois")] },
    { key: GAME, name: "jogo", updatedAt: NOW, docs: [] },
  ],
};
const NO_TITLES = { titles: new Map() };
const foldersOf = (index) => index.folders.map(({ folder, docs }) => [folder, docs.map(({ file }) => file)]);

describe("a project's documents in order", () => {
  it("groups them by folder, the root first, with the README on top and numbers in counting order", () => {
    const index = libraryIndex(LIBRARY, { projectKey: SHOP });
    assert.deepEqual(foldersOf(index), [["", ["README.md", "CHANGELOG.md"]], ["docs", ["deploy.md"]], ["docs/adr", ["2.md", "10.md"]]]);
    assert.equal(firstDocOf(index), "README.md");
    assert.equal(index.total, 5);
  });

  it("starts on a project with something to read, unless one was chosen", () => {
    assert.equal(libraryIndex(LIBRARY).chosenKey, SHOP);
    assert.equal(libraryIndex(LIBRARY, { projectKey: GAME }).chosenKey, GAME);
    assert.equal(libraryIndex(LIBRARY, { projectKey: "c:/demo/gone" }).chosenKey, SHOP);
    assert.equal(libraryIndex(null).chosenKey, null);
  });

  it("finds by title or path, whatever the accents", () => {
    assert.deepEqual(foldersOf(libraryIndex(LIBRARY, { projectKey: SHOP, query: "mudancas" })), [["", ["CHANGELOG.md"]]]);
    assert.deepEqual(foldersOf(libraryIndex(LIBRARY, { projectKey: SHOP, query: "docs publicar" })), [["docs", ["deploy.md"]]]);
  });

  it("joins what the collector found inside the texts, with the line it found", () => {
    const index = libraryIndex(LIBRARY, { projectKey: SHOP, query: "publicar", hits: new Map([["README.md", "Veja como publicar."]]) });
    assert.deepEqual(foldersOf(index), [["", ["README.md"]], ["docs", ["deploy.md"]]]);
    assert.deepEqual(index.folders.map(({ docs }) => docs[0].excerpt), ["Veja como publicar.", ""]);
    assert.match(renderLibraryList(index, null), /Veja como <mark>publicar<\/mark>\./);
    assert.match(librarySummary(index), /^2 de 5 documentos/);
  });
});

describe("words to mark", () => {
  it("cuts the text at each word found, whatever the accents, and leaves it as it was written", () => {
    const parts = matchingParts("Sessão e sessao", ["sessao"]);
    assert.deepEqual(parts, [{ text: "Sessão", isMatch: true }, { text: " e ", isMatch: false }, { text: "sessao", isMatch: true }]);
    assert.deepEqual(matchingParts("nada", ["x"]), [{ text: "nada", isMatch: false }]);
    assert.deepEqual(matchingParts("ababa 👋", ["aba", "bab"]).map(({ text }) => text).join(""), "ababa 👋");
  });
});

describe("documentation as text to read", () => {
  it("drops the front matter, the comments and the tags, keeping what they say", () => {
    assert.equal(readableMarkdown("---\nowner: ana\n---\n<p align=\"center\">\n  <img src=\"x.png\">\n  <b>Loja</b>\n</p>\n<!-- nota -->\n\n# Uso\n"), "<b>Loja</b>".replace(/<\/?b>/g, "") + "\n\n# Uso");
  });

  it("leaves code and links in angle brackets as they were written", () => {
    const text = "Use `List<String>` e veja <https://exemplo.dev>.\n\n```html\n<b>fica</b>\n<!-- fica -->\n```\n\nfim";
    assert.equal(readableMarkdown(text), text);
    assert.equal(readableMarkdown("```\n<b>sem fim</b>"), "```\n<b>sem fim</b>");
  });
});

describe("links between documents", () => {
  const paths = new Set(["README.md", "docs/guia.md", "docs/adr/2 dois.md"]);
  const target = (from, href) => docLinkTarget(from, href, paths);

  it("finds the document a link leads to, from where it was written", () => {
    assert.deepEqual(target("README.md", "docs/guia.md#Uso"), { path: "docs/guia.md", anchor: "uso" });
    assert.deepEqual(target("docs/adr/1.md", "../../README.md"), { path: "README.md", anchor: "" });
    assert.deepEqual(target("docs/guia.md", "./adr/2%20dois.md?plain=1"), { path: "docs/adr/2 dois.md", anchor: "" });
    assert.deepEqual(target("docs/guia.md", "/README.md"), { path: "README.md", anchor: "" });
    assert.deepEqual(target("docs/guia.md", "#o-que-%C3%A9"), { path: "docs/guia.md", anchor: "o-que-é" });
  });

  it("leads nowhere outside the library", () => {
    for (const href of ["../LICENSE", "../../fora.md", "https://exemplo.dev/README.md", "javascript:alert(1)", "//exemplo.dev", "docs/100%.md"]) assert.equal(target("README.md", href), null, href);
  });

  it("names a heading the way GitHub does", () => {
    assert.equal(headingSlug(" Como os instaladores mexem na sua configuração? "), "como-os-instaladores-mexem-na-sua-configuração");
    assert.equal(headingSlug("4.4 hooks & `x_y`"), "44-hooks--x_y");
  });

  it("writes only web links and links to documents it has, and never the file's own HTML", () => {
    const titles = new Map([["README.md", "Loja \"online\""]]);
    const html = docMarkdownHtml("[site](https://exemplo.dev) [volta](../README.md#uso) [x](javascript:alert(1)) [y](outro.md)\n\n<a data-doc-link=\"z\">z</a> ![foto](x.png)\n\n```js\n<b>\n```", { path: "docs/a.md", titles });
    assert.match(html, /<a href="https:\/\/exemplo\.dev" title="https:\/\/exemplo\.dev">site<\/a>/);
    assert.match(html, /<a data-doc-link="README\.md#uso" title="Loja &quot;online&quot;">volta<\/a>/);
    assert.equal(html.match(/<a /g).length, 2);
    assert.ok(!/javascript:|<img|<b>/.test(html));
  });
});

describe("library screen", () => {
  it("lists folders and titles, marks the open document and escapes what the files say", () => {
    const html = renderLibraryList(libraryIndex(LIBRARY, { projectKey: SHOP }), "README.md");
    assert.match(html, /Raiz do projeto/);
    assert.match(html, /data-doc="README\.md" aria-current="true"/);
    assert.equal(html.match(/aria-current/g).length, 1);

    const hostile = { projects: [{ key: "\"><i>", name: "<u>", updatedAt: NOW, docs: [doc("<b>/\"><i>.md", "<script>x</script>")] }] };
    const index = libraryIndex(hostile);
    const drawn = renderLibraryList(index, null) + renderLibraryProjects(index);
    assert.ok(!/<script|<u>|<i>/.test(drawn));
    assert.match(drawn, /<span class="browse-place">&lt;b&gt;<\/span>/);
    assert.ok(!/<script/.test(renderDoc({ path: "<script>", text: "<script>x</script>", isTruncated: false }, NO_TITLES)));
  });

  it("says why there is nothing to list, and when a document was cut", () => {
    assert.match(renderLibraryList(libraryIndex(null), null), /próxima sessão/);
    assert.match(renderLibraryList(libraryIndex(LIBRARY, { projectKey: GAME }), null), /não tem arquivos Markdown/);
    assert.match(renderLibraryList(libraryIndex(LIBRARY, { projectKey: SHOP, query: "nada disso" }), null), /Nenhum documento com essas palavras/);
    assert.match(renderDoc({ path: "a.md", text: "a", isTruncated: true }, NO_TITLES), /foi cortado/);
    assert.equal(librarySummary(libraryIndex(LIBRARY, { projectKey: GAME })), "");
  });

  it("offers the way back to the document a link was followed from, and an outline of the headings", () => {
    const titles = new Map([["README.md", "Loja"]]);
    assert.match(renderDoc({ path: "a.md", text: "a", isTruncated: false }, { titles, cameFrom: "README.md" }), /data-doc-back>Voltar para Loja</);
    assert.ok(!renderDoc({ path: "a.md", text: "a", isTruncated: false }, { titles }).includes("data-doc-back"));
    assert.match(renderOutline([{ text: "<b>Uso</b>", level: 2 }]), /data-heading="0" data-level="2">&lt;b&gt;Uso/);
    assert.equal(renderOutline([]), "");
  });
});

const settled = () => new Promise((resolve) => setImmediate(resolve));

function openLibrary(control) {
  const { dialog, parts } = fakeDialogOf((selector) => /data-library-(\w+)/.exec(selector)[1]);
  return { screen: createLibraryDialog({ dialog, control }), dialog, parts };
}

describe("library dialog", () => {
  it("opens on the bookcase's project with its README, and shows only the last document picked", async () => {
    const waiting = new Map();
    const loadDoc = (key, path) => new Promise((resolve) => waiting.set(path, () => resolve({ path, text: `texto de ${path}`, isTruncated: false })));
    const { screen, dialog, parts } = openLibrary({ loadLibrary: async () => LIBRARY, loadDoc });
    const shown = screen.show(SHOP);
    await settled();
    waiting.get("README.md")();
    await shown;
    assert.equal(dialog.open, true);
    assert.match(parts.project.innerHTML, /selected>loja/);
    assert.match(parts.page.innerHTML, /texto de README\.md/);

    parts.list.handlers.click(clickOn("data-doc", { doc: "CHANGELOG.md" }));
    parts.list.handlers.click(clickOn("data-doc", { doc: "docs/deploy.md" }));
    waiting.get("docs/deploy.md")();
    waiting.get("CHANGELOG.md")();
    await settled();
    assert.match(parts.page.innerHTML, /texto de docs\/deploy\.md/);
  });

  it("follows a link to another document and comes back", async () => {
    const { screen, parts } = openLibrary({ loadLibrary: async () => LIBRARY, loadDoc: async (key, path) => ({ path, text: `texto de ${path}`, isTruncated: false }) });
    await screen.show(SHOP);
    parts.page.handlers.click(clickOn("data-doc-link", { docLink: "docs/deploy.md#antes" }));
    await settled();
    assert.match(parts.page.innerHTML, /Voltar para Loja[\s\S]*texto de docs\/deploy\.md/);
    parts.page.handlers.click(clickOn("data-doc-back", {}));
    await settled();
    assert.match(parts.page.innerHTML, /texto de README\.md/);
    assert.ok(!parts.page.innerHTML.includes("data-doc-back"));
  });

  it("tells an old collector from a failure", async () => {
    for (const [answer, message] of [[{ isCollectorOutdated: true }, /Reconstrua/], [null, /Não deu para ler/]]) {
      const { screen, parts } = openLibrary({ loadLibrary: async () => answer });
      await screen.show();
      assert.match(parts.status.textContent, message);
    }
  });
});

describe("a bookcase for each project", () => {
  const project = (key, order, agents = {}) => ({ key, name: key, template: "cafe", createdAt: order, updatedAt: order, agents });
  const layout = layoutHeadquarters({});
  const keysOf = (shelves) => shelves.map(({ projectKey }) => projectKey);

  it("goes only to projects with documentation, and leaves the others with the room's own books", () => {
    const projects = { a: project("a", 1), b: project("b", 2), c: project("c", 3) };
    assert.deepEqual(keysOf(projectShelves(layout, projects, { a: 3, b: 0 })), ["a", null, null, null, null]);
    assert.deepEqual(keysOf(projectShelves(layout, projects)), [null, null, null, null, null]);
  });

  it("stays with the projects in use and then the most recent when there are more than bookcases", () => {
    const projects = Object.fromEntries(Array.from({ length: 8 }, (_, i) => [`p${i}`, project(`p${i}`, i, i === 0 ? { x: {} } : {})]));
    const counts = Object.fromEntries(Object.keys(projects).map((key) => [key, 1]));
    assert.deepEqual(keysOf(projectShelves(layout, projects, counts)), ["p0", "p4", "p5", "p6", "p7"]);
  });
});

describe("demo library", () => {
  it("counts what it lists, and has every document it lists", () => {
    const projects = Object.fromEntries(["a", "b", "c", "d"].map((key) => [key, { key, name: key }]));
    const { projects: listed } = demoLibrary(projects, NOW);
    assert.deepEqual(Object.fromEntries(listed.map(({ key, docs }) => [key, docs.length])), demoDocCounts(projects));
    assert.ok(listed.every(({ docs }) => docs.length > 0 && docs.every(({ path }) => demoDoc(path))));
  });

  it("finds inside the texts like the collector does", () => {
    assert.deepEqual(searchDemoDocs("postgres"), [{ path: "docs/decisoes/0001-banco-de-dados.md", excerpt: "**Decisão:** Postgres." }]);
  });
});
