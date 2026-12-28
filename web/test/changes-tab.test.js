import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { createChangesTab } from "../scripts/app/changes-tab.js";
import { observeOffice } from "../scripts/domain/notices/office-notices.js";
import { noticeText } from "../scripts/domain/notices/notice-text.js";
import { withAgentChanges } from "../scripts/domain/office/agent-changes.js";
import { islandChanges } from "../scripts/domain/office/island-changes.js";
import { changesOverview, diffRows } from "../scripts/domain/work-sheet/changes-overview.js";
import { workTabs } from "../scripts/domain/work-sheet/work-tabs.js";
import { agentWorkSignalOf } from "../scripts/domain/work-signals/agent-work-signal.js";
import { renderChangesTab } from "../scripts/view/sheet/changes-tab-view.js";
import { renderIslandChanges } from "../scripts/view/sheet/island-sheet-view.js";

const NOW = 1_800_000_000_000;
const VERA = "claude:1";
const OTTO = "claude:2";
const HELPER = "claude:1:h";
const NOTHING_SHARED = { files: 2, added: 10, removed: 3, conflicts: [] };
const sharedWith = (key, path = "src/cart.js") => ({ files: 1, added: 2, removed: 1, conflicts: [{ path, withAgentKeys: [key], at: NOW }] });

const agent = (key, name, extra = {}) => ({ key, name, kind: "main", source: "claude", status: "idle", log: [], tests: null, startedAt: NOW, ...extra });
const team = () => ({ "c:/loja": { key: "c:/loja", name: "loja-online", agents: { [VERA]: agent(VERA, "Vera"), [OTTO]: agent(OTTO, "Otto"), [HELPER]: agent(HELPER, "Iara", { kind: "subagent" }) } } });
const teamWith = (summaries) => withAgentChanges(team(), summaries);
const agentsOf = (projects) => projects["c:/loja"].agents;
const file = (overrides = {}) => ({
  path: "src/cart.js", isNew: false, added: 1, removed: 1, lastAt: NOW,
  changes: [{ at: NOW, agentKey: VERA, isClipped: false, hunks: [{ oldStart: 10, newStart: 10, lines: [" keep", "-<old>", "+new", " end"] }] }], ...overrides,
});

describe("what an agent changed", () => {
  it("numbers each line of a diff by the file it is in", () => {
    const rows = diffRows({ oldStart: 10, newStart: 20, lines: [" a", "-b", "+c", "+d", " e", "\\ No newline at end of file"] });
    assert.deepEqual(rows.map(({ kind, number }) => [kind, number]), [["same", 20], ["del", 11], ["add", 21], ["add", 22], ["same", 23]]);
    assert.deepEqual(diffRows({ oldStart: null, newStart: null, lines: ["-a", "+b"] }).map(({ number }) => number), [null, null]);
  });

  it("names who is in the same file, on the agent, its tab and the sign over it", () => {
    const agents = agentsOf(teamWith({ [VERA]: sharedWith(OTTO), [OTTO]: sharedWith(VERA), toString: 3 }));
    assert.deepEqual(agents[VERA].changes.conflicts[0].withNames, ["Otto"]);
    assert.equal(agents[HELPER].changes, null);
    const tab = workTabs(agents[VERA], "now").find(({ id }) => id === "changes");
    assert.deepEqual([tab.count, tab.hasAlert], [1, true]);
    assert.equal(workTabs(agents[VERA], "changes").find(({ id }) => id === "changes").hasAlert, false);
    assert.equal(agentWorkSignalOf(agents[VERA], NOW).kind, "conflict");
    assert.equal(agentWorkSignalOf(agents[HELPER], NOW).kind, null);
  });

  it("adds up the sessions of an island without counting a subagent twice", () => {
    const summaries = { [VERA]: { ...sharedWith(OTTO), files: 3 }, [OTTO]: sharedWith(VERA), [HELPER]: NOTHING_SHARED };
    const changes = islandChanges(Object.values(agentsOf(teamWith(summaries))));
    assert.deepEqual(changes, { files: 4, added: 4, removed: 2, conflicts: [{ path: "src/cart.js", names: ["Otto", "Vera"] }] });
    assert.match(renderIslandChanges(changes), /Otto e Vera mudaram src\/cart\.js/);
    assert.equal(islandChanges(Object.values(agentsOf(teamWith({})))), null);
    assert.match(renderIslandChanges(null), /Nenhum arquivo/);
  });

  it("calls once for a new conflict, in the name of both and without the file", () => {
    const state = (summaries) => ({ mode: "live", pending: [], projects: teamWith(summaries) });
    const both = { [VERA]: sharedWith(OTTO), [OTTO]: sharedWith(VERA) };
    const quiet = observeOffice(null, state({}), NOW);
    const told = observeOffice(quiet.memory, state(both), NOW + 1_000);
    assert.deepEqual(told.notices.map(({ kind, agentKey }) => [kind, agentKey]), [["same-file", VERA]]);
    assert.deepEqual(noticeText(told.notices[0]), { title: "Vera e Otto mudaram o mesmo arquivo", body: "loja-online" });
    assert.deepEqual(observeOffice(told.memory, state(both), NOW + 2_000).notices, []);
    assert.deepEqual(observeOffice(null, state(both), NOW).notices, []);
  });

  it("draws the files with their counts, lines and warning, everything escaped", () => {
    const vera = agentsOf(teamWith({ [VERA]: sharedWith(OTTO) }))[VERA];
    const byHelper = { at: NOW, agentKey: HELPER, isClipped: true, hunks: [] };
    const files = [file(), file({ path: "docs/<x>.md", isNew: true, changes: [byHelper] })];
    const html = renderChangesTab(changesOverview(vera, files), "ready");
    assert.match(html, /<b>2 arquivos<\/b>/);
    assert.match(html, /diff-line del"><span class="diff-number" aria-hidden="true">11<\/span>.*&lt;old&gt;/);
    assert.match(html, /Otto também mudou este arquivo/);
    assert.match(html, /por um subagente/);
    assert.match(html, /não ficaram guardadas/);
    assert.match(html, /comando do terminal/);
    assert.doesNotMatch(html, /<x>|<old>/);
    assert.match(renderChangesTab([], "ready"), /Nenhum arquivo alterado/);
    assert.match(renderChangesTab(null, "failed"), /Não deu para buscar/);
  });
});

describe("the changes tab, in the page", () => {
  beforeEach(() => { globalThis.document = { activeElement: null }; });
  afterEach(() => { delete globalThis.document; });

  const settle = () => new Promise((resolve) => setImmediate(resolve));

  function openTab() {
    const asked = [];
    const fileOf = (path, open) => ({ dataset: { changeFile: path }, open });
    const element = {
      parts: [], contains: () => false,
      set innerHTML(html) { this.html = html; this.parts = html.split(",").map((path) => fileOf(path, false)); },
      querySelectorAll(selector) { return selector.includes("[open]") ? this.parts.filter(({ open }) => open) : this.parts; },
    };
    const control = { loadChanges: () => new Promise((resolve, reject) => asked.push({ resolve, reject })) };
    const view = { changes: (current, { files, loading }) => (files ? files.join(",") : loading) };
    return { element, asked, tab: createChangesTab({ elementOf: () => element, control, view }) };
  }
  const withFiles = (files) => agent(VERA, "Vera", { changes: { ...NOTHING_SHARED, files } });

  it("asks again only when the stream says there is more, and keeps what is on the screen meanwhile", async () => {
    const { element, asked, tab } = openTab();
    tab.show(withFiles(1));
    tab.show(withFiles(1));
    assert.equal(asked.length, 1);
    asked[0].resolve(["a.js"]);
    await settle();
    element.parts[0].open = true;
    tab.show(withFiles(2));
    assert.deepEqual([asked.length, element.html], [2, "a.js"]);
    asked[1].resolve(["b.js", "a.js"]);
    await settle();
    assert.deepEqual(element.parts.map(({ dataset, open }) => [dataset.changeFile, open]), [["b.js", false], ["a.js", true]]);
  });

  it("tries again after a failure, and an answer for another agent is not drawn", async () => {
    const { element, asked, tab } = openTab();
    tab.show(withFiles(1));
    asked[0].reject(new Error("500"));
    await settle();
    assert.equal(element.html, "failed");
    tab.show(withFiles(1));
    assert.equal(asked.length, 2);
    tab.show(agent(OTTO, "Otto", { changes: null }));
    asked[1].resolve(["a.js"]);
    await settle();
    assert.equal(element.html, "loading");
  });
});
