import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { awaySummary } from "../scripts/domain/away/away-summary.js";
import { renderAway } from "../scripts/view/hud/away-view.js";

const NOW = 1_800_000_000_000;
const HOUR = 3_600_000;
const SHOP = "c:/projetos/loja";
const VERA = "claude:1";
const OTTO = "claude:2";
const IARA = "claude:3";

const agent = (key, name, status = "idle") => ({ key, name, status });
const office = (agents = [agent(VERA, "Vera"), agent(OTTO, "Otto"), agent(IARA, "Iara")], pending = []) => ({
  pending, projects: { [SHOP]: { key: SHOP, name: "loja <online>", agents: Object.fromEntries(agents.map((one) => [one.key, one])) } },
});
let clock = NOW - HOUR;
const entry = (kind, agentKey, extra = {}) => ({ at: clock += 1_000, kind, agentKey, projectKey: SHOP, ...extra });
const summaryOf = (entries, state = office()) => awaySummary({ entries, since: NOW - HOUR, now: NOW }, state);
const keysOf = (people) => people.map(({ agentKey }) => agentKey);

describe("what happened while the person was away", () => {
  it("says nothing when nothing happened, even if some cost came in or someone was already waiting", () => {
    assert.equal(summaryOf([]), null);
    assert.equal(summaryOf([{ at: NOW, kind: "cost", projectKey: SHOP, costUsd: 1 }], office([agent(VERA, "Vera", "needs_you")])), null);
  });

  it("puts each agent in one place: who waits now first, then who failed, then who finished", () => {
    const entries = [
      entry("turn-finished", VERA), entry("request", VERA), entry("tests", OTTO, { isOk: false, passed: 4, failed: 2 }), entry("turn-finished", OTTO),
      entry("turn-finished", IARA), entry("turn-finished", IARA), { at: NOW, kind: "cost", projectKey: SHOP, costUsd: 0.5 }, { at: NOW, kind: "cost", projectKey: SHOP, costUsd: 0.25 },
    ];
    const summary = summaryOf(entries, office([agent(VERA, "Vera", "needs_you"), agent(OTTO, "Otto"), agent(IARA, "Iara")]));
    assert.deepEqual([keysOf(summary.waiting), keysOf(summary.failed), keysOf(summary.finished)], [[VERA], [OTTO], [IARA]]);
    assert.deepEqual(summary.failed[0].outcome, { failure: "tests", failed: 2 });
    assert.equal(summary.finished[0].outcome.turns, 2);
    assert.deepEqual(summary.totals, { requests: 1, turns: 4, runs: 1, failedRuns: 1, costUsd: 0.75 });
  });

  it("does not hold against an agent what it already got over", () => {
    const summary = summaryOf([entry("error", VERA), entry("turn-finished", VERA), entry("tests", OTTO, { isOk: false, failed: 1 }), entry("tests", OTTO, { isOk: true, passed: 9 }), entry("turn-finished", OTTO)]);
    assert.deepEqual([keysOf(summary.failed), keysOf(summary.finished)], [[], [VERA, OTTO]]);
  });

  it("still tells of a session that left, without a button to open it", () => {
    const html = renderAway(summaryOf([entry("session-closed", "claude:gone", { projectKey: "c:/projetos/antigo" }), entry("error", VERA)]));
    assert.match(html, /<span class="away-line"><b>Uma sessão que já saiu<\/b> <span class="muted">antigo<\/span>/);
    assert.match(html, /<button type="button" class="away-line" data-agent="claude:1"><b>Vera<\/b> <span class="muted">loja &lt;online&gt;<\/span>/);
    assert.match(html, /1 h 00 fora/);
  });

  it("keeps a long list short", () => {
    const many = Array.from({ length: 8 }, (_, index) => agent(`claude:m${index}`, `Agente ${index}`));
    const html = renderAway(summaryOf(many.map(({ key }) => entry("turn-finished", key)), office(many)));
    assert.equal(html.match(/data-agent=/g).length, 5);
    assert.match(html, /e mais 3/);
  });
});
