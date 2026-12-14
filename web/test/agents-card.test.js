import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { looksOf } from "../scripts/domain/office/agent-looks.js";
import { agentsRoster } from "../scripts/domain/office/agents-roster.js";
import { renderAgentsCard } from "../scripts/view/hud/agents-card-view.js";
import { renderAgentPortrait } from "../scripts/view/shared/agent-portrait.js";

const ACCOUNTS = { personal: { label: "Pessoal" }, work: { label: "Trabalho" } };
const checklist = (done, total) => ({ items: Array.from({ length: total }, (_, index) => ({ id: index, text: `t${index}`, status: index < done ? "completed" : "pending" })) });
const agent = (key, extra = {}) => ({ key, name: key, label: "Claude Code", kind: "main", status: "working", actionId: null, subject: null, action: "", ...extra });

const LOJA = {
  key: "c:/loja", name: "loja", template: "cafe",
  agents: {
    "claude:a": agent("claude:a", { name: "Ana", status: "idle", accountId: "work", checklist: checklist(1, 3) }),
    "claude:b": agent("claude:b", { name: "Bia", status: "needs_you", accountId: "personal", checklist: checklist(2, 2) }),
    "claude:a:s1": agent("claude:a:s1", { name: "Caio", kind: "subagent", parentKey: "claude:a", label: "test-runner", accountId: "work" }),
    "claude:x:s2": agent("claude:x:s2", { name: "Duda", kind: "subagent", parentKey: "claude:x", label: "Explore" }),
  },
};
const EMPTY = { key: "c:/vazio", name: "vazio", template: "cafe", agents: {} };
const JOGO = { key: "c:/jogo", name: "jogo", template: "cafe", agents: { "codex:z": agent("codex:z", { name: "Zeca", label: "Codex" }) } };

describe("agents roster", () => {
  it("lists only projects with agents, in the room list's order, with the accounts and the checklists added up", () => {
    const roster = agentsRoster({ [LOJA.key]: LOJA, [EMPTY.key]: EMPTY, [JOGO.key]: JOGO }, { order: [JOGO.key, LOJA.key], accounts: ACCOUNTS });
    assert.deepEqual(roster.map(({ name }) => name), ["jogo", "loja"]);
    const loja = roster[1];
    assert.deepEqual([loja.count, loja.tasks, [...loja.accounts].sort()], [4, { done: 3, total: 5 }, ["Pessoal", "Trabalho"]]);
    assert.equal(roster[0].tasks, null);
  });

  it("puts each subagent under its session, the most urgent first, and a subagent without its session on its own", () => {
    const [loja] = agentsRoster({ [LOJA.key]: LOJA }, { accounts: ACCOUNTS });
    assert.deepEqual(loja.members.map(({ name }) => name), ["Bia", "Duda", "Ana"]);
    const ana = loja.members[2];
    assert.deepEqual(ana.children.map(({ name, role, isSubagent }) => [name, role, isSubagent]), [["Caio", "test-runner", true]]);
    assert.deepEqual([ana.role, ana.account], [null, "Trabalho"]);
  });

  it("leaves the account out with a single account, as the agent sheet does", () => {
    const [loja] = agentsRoster({ [LOJA.key]: LOJA }, { accounts: { personal: { label: "Pessoal" } } });
    assert.deepEqual(loja.accounts, []);
    assert.equal(loja.members[0].account, null);
  });
});

describe("agents who left", () => {
  it("leave the card as they leave the map: a closed session, a subagent that handed in its task, a project with nobody left", () => {
    const project = { key: "c:/p", name: "p", template: "cafe", agents: {
      "claude:on": agent("claude:on", { name: "Mel" }),
      "claude:on:s1": agent("claude:on:s1", { name: "Pedro", kind: "subagent", parentKey: "claude:on", endedAt: 5 }),
      "claude:off": agent("claude:off", { name: "Davi", endedAt: 9 }),
    } };
    const gone = { key: "c:/q", name: "q", template: "cafe", agents: { "claude:x": agent("claude:x", { endedAt: 1 }) } };
    const roster = agentsRoster({ [project.key]: project, [gone.key]: gone });
    assert.deepEqual(roster.map(({ name, count }) => [name, count]), [["p", 1]]);
    assert.deepEqual(roster[0].members.map(({ name, children }) => [name, children.length]), [["Mel", 0]]);
  });
});

describe("agents card", () => {
  it("shows each agent as a button to its sheet, with its role, what it is doing and its status, escaped", () => {
    const hostile = { key: "c:/x", name: "<x>", template: "cafe", agents: { "claude:h": agent("claude:h", { name: "<img src=x>", action: "<b>rm</b>" }) } };
    const html = renderAgentsCard(agentsRoster({ [hostile.key]: hostile, [LOJA.key]: LOJA }, { accounts: ACCOUNTS }));
    assert.ok(!html.includes("<img src=x>") && !html.includes("<b>rm</b>") && !html.includes("<x>"));
    assert.match(html, /data-agent="claude:a:s1"/);
    assert.match(html, /<span class="hq-agent-role">Principal<\/span>/);
    assert.match(html, /<span class="hq-agent-role">test-runner<\/span>/);
    assert.match(html, /1 subagente/);
    assert.match(html, /3\/5 tarefas/);
    assert.match(html, /data-project="c:\/loja"/);
  });

  it("says when nobody is working", () => {
    assert.match(renderAgentsCard([]), /Nenhum agente trabalhando agora/);
  });
});

describe("agent portrait", () => {
  it("paints the face with the character's own skin, hair and shirt", () => {
    const look = looksOf("claude:a");
    const svg = renderAgentPortrait("claude:a");
    for (const color of [look.skin, look.hair, look.shirt]) assert.ok(svg.includes(`fill="${color}"`), color);
    assert.match(svg, /aria-hidden="true"/);
    assert.equal(renderAgentPortrait("claude:a"), svg);
  });
});
