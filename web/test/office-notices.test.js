import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { NOTICE_KINDS, observeOffice, peopleWaiting } from "../scripts/domain/notices/office-notices.js";
import { noticeText, titleWithCount } from "../scripts/domain/notices/notice-text.js";

const NOW = 1_800_000_000_000;
const MINUTE = 60_000;
const VERA = "claude:1";

const agentOf = (status, extra = {}) => ({ key: VERA, name: "Vera", kind: "main", status, startedAt: NOW - 10 * MINUTE, log: [], tests: null, ...extra });
const officeOf = (agent, { pending = [], mode = "live" } = {}) => ({ mode, pending, projects: { "c:/loja": { key: "c:/loja", name: "loja-online", agents: agent ? { [agent.key]: agent } : {} } } });
const request = (id) => ({ id, agentKey: VERA, kind: "permission", detail: "rm -rf segredo", expiresAt: NOW + MINUTE });
const failedRun = (finishedAt) => ({ lastRun: { isOk: false, failed: 2, passed: 3, finishedAt } });

// Shows the office state by state, a second apart unless said, and gives the notices of each one.
function watch(...steps) {
  let memory = null;
  let now = NOW;
  return steps.map(([state, afterMs = 1_000]) => {
    now += afterMs;
    const seen = observeOffice(memory, state, now);
    memory = seen.memory;
    return seen.notices.map(({ kind }) => kind);
  });
}

describe("office notices", () => {
  it("says nothing about what was already there when the page opened", () => {
    const state = officeOf(agentOf("needs_you", { tests: failedRun(NOW) }), { pending: [request("p1")] });
    assert.deepEqual(watch([{ mode: "connecting", projects: {}, pending: [] }], [state], [state]), [[], [], []]);
  });

  it("tells once that an agent needs you, with who and where but never what it asked to run", () => {
    const before = observeOffice(null, officeOf(agentOf("working")), NOW);
    const asked = officeOf(agentOf("needs_you"), { pending: [request("p1")] });
    const { memory, notices } = observeOffice(before.memory, asked, NOW + 1_000);
    assert.deepEqual(notices, [{ kind: "needs-you", agentKey: VERA, agentName: "Vera", projectName: "loja-online", tag: `needs-you:${VERA}` }]);
    assert.deepEqual(observeOffice(memory, asked, NOW + 2_000).notices, []);
  });

  it("does not tell twice when the status and the request arrive one after the other", () => {
    assert.deepEqual(watch(
      [officeOf(agentOf("working"))],
      [officeOf(agentOf("needs_you"))],
      [officeOf(agentOf("needs_you"), { pending: [request("p1")] })],
    ), [[], ["needs-you"], []]);
  });

  it("tells about the next request of an agent that was already waiting", () => {
    const first = officeOf(agentOf("needs_you"), { pending: [request("p1")] });
    const second = officeOf(agentOf("needs_you"), { pending: [request("p2")] });
    assert.deepEqual(watch([officeOf(agentOf("working"))], [first], [second, MINUTE]), [[], ["needs-you"], ["needs-you"]]);
  });

  it("tells that a turn ended only when it took more than a minute", () => {
    const long = watch([officeOf(agentOf("idle"))], [officeOf(agentOf("working"))], [officeOf(agentOf("needs_you")), MINUTE], [officeOf(agentOf("break")), 5_000]);
    assert.deepEqual(long.at(-1), ["turn-finished"]);
    const short = watch([officeOf(agentOf("idle"))], [officeOf(agentOf("working"))], [officeOf(agentOf("break")), 30_000]);
    assert.deepEqual(short.at(-1), []);
  });

  it("measures a turn that was already going from the message that started it", () => {
    const log = [{ at: NOW - 5 * MINUTE, actionId: "prompt-received" }, { at: NOW, actionId: "running" }];
    assert.deepEqual(watch([officeOf(agentOf("working", { log }))], [officeOf(agentOf("break", { log }))]), [[], ["turn-finished"]]);
  });

  it("takes Codex waiting for an answer as the end of its turn", () => {
    assert.deepEqual(watch([officeOf(agentOf("working"))], [officeOf(agentOf("waiting")), 2 * MINUTE]).at(-1), ["turn-finished"]);
  });

  it("leaves the end of a subagent and of a break to the map", () => {
    const helper = (status) => officeOf(agentOf(status, { kind: "subagent" }));
    assert.deepEqual(watch([helper("working")], [helper("break"), 2 * MINUTE]).at(-1), []);
    assert.deepEqual(watch([officeOf(agentOf("break"))], [officeOf(agentOf("idle")), 5 * MINUTE]).at(-1), []);
  });

  it("tells that a session stopped with an error and that a run failed, once each", () => {
    assert.deepEqual(watch([officeOf(agentOf("working"))], [officeOf(agentOf("blocked"))], [officeOf(agentOf("blocked"))]), [[], ["error"], []]);
    const failing = officeOf(agentOf("working", { tests: failedRun(NOW + MINUTE) }));
    assert.deepEqual(watch([officeOf(agentOf("working"))], [failing], [failing]), [[], ["tests-failed"], []]);
  });

  it("says nothing about an agent that has just come in unless it needs you", () => {
    assert.deepEqual(watch([officeOf(null)], [officeOf(agentOf("blocked", { tests: failedRun(NOW) }))]), [[], []]);
    assert.deepEqual(watch([officeOf(null)], [officeOf(agentOf("needs_you"))]), [[], ["needs-you"]]);
  });

  it("starts over when the page goes from the demo to the live office", () => {
    const demo = officeOf(agentOf("working"), { mode: "demo" });
    assert.deepEqual(watch([demo], [officeOf(agentOf("blocked"))]), [[], []]);
  });

  it("keeps what it knew while the connection is down", () => {
    const working = officeOf(agentOf("working"));
    assert.deepEqual(watch([working], [{ ...working, mode: "offline" }], [officeOf(agentOf("blocked"))]), [[], [], ["error"]]);
  });

  it("counts each agent that waits for you once, with or without a request", () => {
    const state = officeOf(agentOf("needs_you"), { pending: [request("p1"), request("p2")] });
    assert.equal(peopleWaiting(state), 1);
    assert.equal(peopleWaiting(officeOf(agentOf("needs_you"))), 1);
    assert.equal(peopleWaiting(officeOf(agentOf("working"))), 0);
  });
});

describe("notice text", () => {
  it("says who, what happened and where, for every kind", () => {
    const text = (kind) => noticeText({ kind, agentName: "Vera", projectName: "loja-online" });
    assert.deepEqual(text("needs-you"), { title: "Vera precisa de você", body: "loja-online" });
    assert.ok(NOTICE_KINDS.every((kind) => text(kind).title.includes("Vera")));
  });

  it("puts how many wait for you before the page's title", () => {
    assert.equal(titleWithCount("Escritórios dos agentes", 2), "(2) Escritórios dos agentes");
    assert.equal(titleWithCount("Escritórios dos agentes", 0), "Escritórios dos agentes");
  });
});
