import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createToolboxDialog } from "../scripts/app/toolbox-dialog.js";
import { callOf, purposeOf } from "../scripts/domain/toolbox/toolbox-guide.js";
import { toolboxShelves } from "../scripts/domain/toolbox/toolbox-shelves.js";
import { demoToolbox } from "../scripts/infra/demo/demo-toolbox.js";
import { renderToolbox, renderToolboxFilters, renderToolboxItem, renderToolboxProjects, toolboxSummary } from "../scripts/view/office/toolbox-view.js";
import { clickOn, fakeDialogOf } from "./support/fake-element.js";

const NOW = 1_800_000_000_000;
const HOUR = 3_600_000;

const item = (kind, name, origin, from, description = "") => ({ kind, name, description, origin, from });
const TOOLBOX = {
  shared: {
    updatedAt: NOW,
    items: [
      item("skill", "revisar-pr", "user", ".claude/skills", "Revisa uma pull request."),
      item("agent", "test-engineer", "user", ".claude/agents", "Escreve os testes."),
      item("agent", "memorialista", "plugin", "orquestra-office", "Cuida da memória do projeto."),
      item("agent", "code-reviewer", "user", ".claude/agents"),
    ],
  },
  projects: [
    { key: "c:/demo/loja", name: "loja-online", updatedAt: NOW - HOUR, items: [item("skill", "deploy", "project", ".claude/skills", "Publica a versão."), item("agent", "frontend", "project", ".claude/agents")] },
    { key: "c:/demo/jogo", name: "jogo-de-plataforma", updatedAt: NOW - 2 * HOUR, items: [] },
  ],
};

const PROJECT = "c:/demo/loja";
const namesOf = (listed) => listed.groups.flatMap(({ items }) => items.map(({ name }) => name));
const countsOf = (choices) => Object.fromEntries(choices.map(({ value, count }) => [value, count]));

describe("agents and skills on the shelves", () => {
  it("lists the chosen project's items before the shared ones, by place, each place in name order", () => {
    const listed = toolboxShelves(TOOLBOX, { projectKey: PROJECT });

    assert.deepEqual(listed.projects, [{ key: "c:/demo/jogo", name: "jogo-de-plataforma" }, { key: PROJECT, name: "loja-online" }]);
    assert.equal(listed.chosenKey, PROJECT);
    assert.equal(listed.updatedAt, NOW);
    assert.deepEqual(listed.groups.map(({ origin, from, items }) => [origin, from, items.map(({ name }) => name)]), [
      ["project", ".claude/agents", ["frontend"]],
      ["project", ".claude/skills", ["deploy"]],
      ["user", ".claude/agents", ["code-reviewer", "test-engineer"]],
      ["user", ".claude/skills", ["revisar-pr"]],
      ["plugin", "orquestra-office", ["memorialista"]],
    ]);
    assert.equal(listed.total, 6);
  });

  it("filters by kind and origin, and each filter counts what it would show with the other as it is", () => {
    const listed = toolboxShelves(TOOLBOX, { projectKey: PROJECT, kind: "agent", origin: "user" });

    assert.deepEqual(namesOf(listed), ["code-reviewer", "test-engineer"]);
    assert.deepEqual(countsOf(listed.kinds), { all: 3, agent: 2, skill: 1 });
    assert.deepEqual(countsOf(listed.origins), { all: 4, project: 1, user: 2, plugin: 1 });
  });

  it("keeps the chosen item while it is listed, and otherwise opens on the first one", () => {
    const selectedOf = (options) => toolboxShelves(TOOLBOX, { projectKey: PROJECT, ...options }).selected?.name ?? null;
    const selectedId = "skill:user:.claude/skills:revisar-pr";

    assert.equal(selectedOf({ selectedId }), "revisar-pr");
    assert.equal(selectedOf({ selectedId, kind: "agent" }), "frontend");
    assert.equal(selectedOf({ query: "nothing like this" }), null);
  });

  it("falls back to the first room when the chosen one is gone, and to the shared items alone without any room", () => {
    assert.equal(toolboxShelves(TOOLBOX, { projectKey: "c:/demo/closed" }).chosenKey, "c:/demo/jogo");

    const alone = toolboxShelves({ shared: TOOLBOX.shared, projects: [] });
    assert.equal(alone.chosenKey, null);
    assert.equal(alone.total, 4);
  });

  it("finds by every word typed, in the name, the description or the place, whatever the accents and case", () => {
    const found = (query) => namesOf(toolboxShelves(TOOLBOX, { projectKey: PROJECT, query }));

    assert.deepEqual(found("MEMORIA"), ["memorialista"]);
    assert.deepEqual(found("orquestra"), ["memorialista"]);
    assert.deepEqual(found("revisa pull"), ["revisar-pr"]);
    assert.deepEqual(found("nothing like this"), []);
  });

  it("says it has nothing only when no session reported yet, not when the search finds nothing", () => {
    assert.equal(toolboxShelves(null).hasItems, false);
    assert.equal(toolboxShelves({ shared: { updatedAt: 0, items: [] }, projects: [] }).updatedAt, null);
    assert.equal(toolboxShelves(TOOLBOX, { query: "nothing like this" }).hasItems, true);
  });
});

describe("how to use an agent or a skill", () => {
  it("splits a description into what it does and when to use it", () => {
    assert.deepEqual(purposeOf("Revisa o diff. Cobre testes. Use antes do merge. Não use em rascunho."), { does: "Revisa o diff. Cobre testes.", when: "Use antes do merge. Não use em rascunho." });
    assert.deepEqual(purposeOf("Use when the user asks for a review."), { does: "", when: "Use when the user asks for a review." });
    assert.deepEqual(purposeOf("**MANDATORY** — load `x` first"), { does: "MANDATORY — load x first", when: "" });
    assert.deepEqual(purposeOf("Users love it. Useful too."), { does: "Users love it. Useful too.", when: "" });
    assert.deepEqual(purposeOf(undefined), { does: "", when: "" });
  });

  it("gives the name to call it by in the tool it belongs to", () => {
    assert.equal(callOf(item("skill", "deploy", "project", ".claude/skills")), "/deploy");
    assert.equal(callOf(item("skill", "memoria", "plugin", "orquestra-office")), "/orquestra-office:memoria");
    assert.equal(callOf(item("agent", "frontend", "project", ".claude/agents")), "@agent-frontend");
    assert.equal(callOf(item("skill", "changelog", "user", ".agents/skills")), "$changelog");
    assert.equal(callOf(item("agent", "debugger", "user", ".codex/agents")), null);
  });
});

describe("agents and skills screen", () => {
  it("draws each group with its place, marks the chosen item and the words found, and shows the counts", () => {
    const listed = toolboxShelves(TOOLBOX, { projectKey: PROJECT, query: "revisa" });
    const html = renderToolbox(listed);

    assert.match(html, /Seus <span class="browse-place">\.claude\/skills<\/span>/);
    assert.match(html, /<mark>revisa<\/mark>r-pr/);
    assert.equal(html.match(/aria-current/g).length, 1);
    assert.match(toolboxSummary(listed), /^1 item · atualizado /);
    assert.match(renderToolboxFilters(listed), /data-value="skill" aria-pressed="false">Skills <span class="chip-count">1</);
    assert.match(renderToolboxFilters(listed), /data-value="agent" aria-pressed="false" disabled/);
  });

  it("shows one item with its purpose, its call and its place, and says what a missing description means", () => {
    const [reviewer] = TOOLBOX.shared.items;
    const html = renderToolboxItem({ ...reviewer, description: "Revisa uma pull request. Use quando pedirem." }, []);
    assert.match(html, /O que faz<\/h4><p>Revisa uma pull request\./);
    assert.match(html, /Quando usar<\/h4><p>Use quando pedirem\./);
    assert.match(html, /data-copy-text="\/revisar-pr"/);
    assert.match(renderToolboxItem(item("agent", "x", "user", ".codex/agents"), []), /Sem descrição/);
    assert.equal(renderToolboxItem(null, []), "");
  });

  it("tells an empty list from a search with no result, and escapes what the files say", () => {
    assert.match(renderToolbox(toolboxShelves(null)), /Ainda não há lista/);
    assert.match(renderToolbox(toolboxShelves(TOOLBOX, { query: "nothing like this" })), /data-clear-filters/);

    const hostile = { shared: { updatedAt: NOW, items: [item("skill", "<img src=x>", "plugin", "<b>", "<script>alert(1)</script>")] }, projects: [{ key: "\"><i>", name: "<u>", updatedAt: NOW, items: [] }] };
    const listed = toolboxShelves(hostile, { query: "script" });
    const html = `${renderToolbox(listed)}${renderToolboxItem(listed.selected, listed.words)}${renderToolboxProjects(listed)}`;
    assert.ok(!/<img|<script|<u>|<i>/.test(html));
    assert.match(html, /<span class="browse-place">&lt;b&gt;<\/span>/);
  });

  it("marks the chosen project, and offers one entry for all when there is no room", () => {
    assert.match(renderToolboxProjects(toolboxShelves(TOOLBOX, { projectKey: PROJECT })), /<option value="c:\/demo\/loja" selected>loja-online<\/option>/);
    assert.match(renderToolboxProjects(toolboxShelves({ shared: TOOLBOX.shared, projects: [] })), /Todos os projetos/);
  });
});

function openScreen(loadToolbox) {
  const { dialog, parts } = fakeDialogOf((selector) => /data-toolbox-(\w+)/.exec(selector)[1]);
  return { screen: createToolboxDialog({ dialog, control: { loadToolbox } }), dialog, parts };
}

describe("agents and skills dialog", () => {
  it("opens on the room it was opened from, then follows the project, the words and the filters", async () => {
    const { screen, dialog, parts } = openScreen(async () => TOOLBOX);

    await screen.show(PROJECT);
    assert.equal(dialog.open, true);
    assert.match(parts.list.innerHTML, /<b>deploy<\/b>/);
    assert.match(parts.status.textContent, /^6 itens/);

    parts.project.value = "c:/demo/jogo";
    parts.project.handlers.change();
    assert.ok(!parts.list.innerHTML.includes("<b>deploy</b>"));

    parts.filters.handlers.click(clickOn("data-filter", { filter: "kind", value: "agent" }));
    assert.match(parts.status.textContent, /^3 itens/);

    parts.search.value = "revisar";
    parts.search.handlers.input();
    assert.match(parts.list.innerHTML, /Nada com essas palavras/);
    parts.list.handlers.click(clickOn("data-clear-filters", {}));
    assert.match(parts.status.textContent, /^4 itens/);
  });

  it("shows the item picked, and on a narrow screen goes to it and back", async () => {
    const { screen, parts } = openScreen(async () => TOOLBOX);
    await screen.show(PROJECT);
    assert.equal(parts.panes.dataset.side, "list");

    parts.list.handlers.click(clickOn("data-item", { item: "skill:user:.claude/skills:revisar-pr" }));
    assert.match(parts.page.innerHTML, /<h3 tabindex="-1">revisar-pr<\/h3>/);
    assert.equal(parts.panes.dataset.side, "page");
    parts.page.handlers.click(clickOn("data-back", {}));
    assert.equal(parts.panes.dataset.side, "list");
  });

  it("opened from a plugin, starts on what it brings", async () => {
    const { screen, parts } = openScreen(async () => TOOLBOX);
    await screen.show(null, { pluginName: "orquestra-office" });
    assert.equal(parts.search.value, "orquestra-office");
    assert.match(parts.status.textContent, /^1 item/);
    assert.match(parts.page.innerHTML, /memorialista/);
  });

  it("says so when the list cannot be read, and how to update an old collector", async () => {
    for (const [answer, message] of [[null, "Não deu para ler a lista de agentes e skills."], [{ isCollectorOutdated: true }, /docker compose up -d --build/]]) {
      const { screen, parts } = openScreen(async () => answer);
      await screen.show();
      assert.equal(parts.list.innerHTML, "");
      assert.match(parts.status.textContent, new RegExp(message));
    }
  });
});

describe("demo agents and skills", () => {
  it("gives every room of the demo its own items besides the shared ones", () => {
    const toolbox = demoToolbox({ a: { key: "c:/projetos/demo/a", name: "a" }, b: { key: "c:/projetos/demo/b", name: "b" } }, NOW);
    const listed = toolboxShelves(toolbox, { projectKey: "c:/projetos/demo/b" });

    assert.deepEqual(listed.projects.map(({ name }) => name), ["a", "b"]);
    assert.ok([...listed.kinds, ...listed.origins].every(({ count }) => count > 0));
  });
});
