import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createPluginsDialog } from "../scripts/app/plugins-dialog.js";
import { installedShelf } from "../scripts/domain/plugins/plugin-shelves.js";
import { demoPlugins } from "../scripts/infra/demo/demo-plugins.js";
import { renderAvailablePlugins, renderInstalledPlugins } from "../scripts/view/office/plugins-view.js";
import { clickOn, fakeDialogOf, fakeElement } from "./support/fake-element.js";

const OFFICE = { id: "orquestra-office@orquestra-office", version: "0.2.0", isEnabled: true };
const FIGMA = { id: "figma@oficial", version: "unknown", isEnabled: true };
const ART = { id: "arte@exemplo", version: "1.0", isEnabled: false };
const TOOLBOX = { shared: { items: [
  { kind: "agent", name: "memorialista", origin: "plugin", from: "orquestra-office" },
  { kind: "skill", name: "memoria", origin: "plugin", from: "orquestra-office" },
  { kind: "skill", name: "passar-o-bastao", origin: "plugin", from: "orquestra-office" },
  { kind: "skill", name: "figma", origin: "user", from: ".claude/skills" },
] } };

describe("installed plugins on the shelf", () => {
  it("puts the office's own first and the ones turned off last, each with what it brings", () => {
    const shelf = installedShelf([ART, FIGMA, OFFICE], TOOLBOX);
    assert.deepEqual(shelf.map(({ name, marketplace, version, brings }) => [name, marketplace, version, brings]), [
      ["orquestra-office", "orquestra-office", "0.2.0", { agent: 1, skill: 2 }],
      ["figma", "oficial", "", null],
      ["arte", "exemplo", "1.0", null],
    ]);
    assert.equal(installedShelf([FIGMA], null)[0].brings, null);
  });
});

describe("plugins views", () => {
  it("escape what the marketplaces say and offer Install only for what is not installed", () => {
    const html = renderAvailablePlugins([
      { id: "a@m", name: "<img>", description: "<script>", marketplace: "m", installCount: 1200, isInstalled: false },
      { id: "b@m", name: "b", description: "", marketplace: "m", installCount: 1, isInstalled: true },
    ], { isSearch: true });
    assert.ok(!html.includes("<img>") && !html.includes("<script>"));
    assert.equal((html.match(/data-plugin-install=/g) ?? []).length, 1);
    assert.match(html, /1\.200 instalações/);
    assert.match(html, /1 instalação</);
    assert.match(html, /2 plugins encontrados/);
    assert.match(renderAvailablePlugins([]), /Nenhum plugin com essas palavras/);
  });

  it("show each installed plugin with its switch, and warn when the office's own is missing", () => {
    const html = renderInstalledPlugins(installedShelf([OFFICE, ART], TOOLBOX));
    assert.match(html, /aria-checked="true" aria-label="orquestra-office ligado"/);
    assert.match(html, /aria-checked="false" aria-label="arte ligado"/);
    assert.match(html, /Traz 1 agente e 2 skills <button[^>]*data-plugin-contents="orquestra-office"/);
    assert.ok(!html.includes("não está instalado"));
    assert.match(renderInstalledPlugins([]), /não está instalado[\s\S]*Nenhum plugin instalado/);
  });
});

const overviewOf = (name) => ({ installed: [FIGMA], available: [{ id: `${name}@m`, name, description: "", marketplace: "m", installCount: 1, isInstalled: false }] });

function openPlugins(control, { onSeeContents = () => {} } = {}) {
  const { dialog, parts } = fakeDialogOf((selector) => /data-plugins(?:="|-)(\w+)/.exec(selector)[1]);
  return { screen: createPluginsDialog({ dialog, control: { loadToolbox: async () => TOOLBOX, ...control }, announce() {}, onSeeContents }), dialog, parts };
}
const settled = () => new Promise((resolve) => setTimeout(resolve));

describe("plugins dialog", () => {
  it("lists the plugins even when the collector cannot say what each one brings", async () => {
    const { screen, parts } = openPlugins({ listPlugins: async () => overviewOf("lint"), loadToolbox: async () => { throw new Error("offline"); } });
    await screen.show();
    assert.match(parts.installed.innerHTML, /figma/);
    assert.match(parts.available.innerHTML, /lint/);
    assert.equal(parts.status.textContent, "");
  });

  it("says how to turn the runner on when it does not answer", async () => {
    const { screen, parts } = openPlugins({ listPlugins: async () => null });
    await screen.show();
    assert.match(parts.status.textContent, /node orquestra\.mjs runner/);
  });

  it("shows only the answer to the last search, whichever arrives first", async (t) => {
    t.mock.timers.enable({ apis: ["setTimeout"] });
    const waiting = new Map();
    const { screen, parts } = openPlugins({ listPlugins: (query) => (query ? new Promise((resolve) => waiting.set(query, () => resolve(overviewOf(query)))) : overviewOf("inicio")) });
    await screen.show();
    for (const query of ["primeira", "segunda"]) {
      parts.search.value = query;
      parts.search.handlers.input();
      t.mock.timers.tick(300);
    }
    waiting.get("segunda")();
    waiting.get("primeira")();
    await new Promise((resolve) => setImmediate(resolve));
    assert.match(parts.available.innerHTML, /segunda/);
  });

  it("turns a plugin off, says so by name, and shows what went wrong instead when it fails", async () => {
    const calls = [];
    let outcome = { isDone: true };
    const { screen, dialog, parts } = openPlugins({ listPlugins: async () => overviewOf("lint"), setPluginEnabled: async (...args) => { calls.push(args); return outcome; } });
    await screen.show();
    const press = () => dialog.handlers.click({ target: { closest: () => ({ ...fakeElement(), dataset: { pluginToggle: "figma@oficial" }, getAttribute: () => "true", setAttribute() {}, removeAttribute() {} }) } });

    press();
    await settled();
    assert.deepEqual(calls, [["figma@oficial", false]]);
    assert.equal(parts.status.textContent, "figma desligado a partir da próxima sessão.");
    outcome = { isDone: false, error: "sem rede" };
    press();
    await settled();
    assert.equal(parts.status.textContent, "sem rede");
  });

  it("opens the list of what a plugin brings", async () => {
    const opened = [];
    const { dialog } = openPlugins({}, { onSeeContents: (name) => opened.push(name) });
    dialog.handlers.click(clickOn("data-plugin-contents", { pluginContents: "figma" }));
    assert.deepEqual(opened, ["figma"]);
  });
});

describe("demo plugins", () => {
  it("answers the search, and gives the first plugins to see what they bring", () => {
    assert.deepEqual(demoPlugins("pixel").available.map(({ name }) => name), ["pixel-art"]);
    assert.ok(demoPlugins("").available.length > 3);
  });
});
