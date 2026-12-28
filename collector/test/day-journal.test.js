import assert from "node:assert/strict";
import { test } from "node:test";
import { normalizeClaudeEvent } from "../src/claude/claude-event.js";
import { createOffice } from "../src/composition.js";
import { createPublicOfficeView } from "../src/office/application/public-office-view.js";
import { createOfficeStore } from "../src/office/domain/office-store.js";
import { savedOfficeStateOf } from "../src/office/domain/saved-office-state.js";
import { postActivity } from "./support/hook-client.js";
import { listenOnFetchablePort } from "./support/listen-on-fetchable-port.js";
import { processWideSecretFile } from "./support/office-secret.js";
import { pairBrowser } from "./support/panel-client.js";

const NOW = 1_800_000_000_000;
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const SHOP = "/home/dev/shop";
const VERA = "claude:s1";

const openStore = (saved) => createOfficeStore(saved, { now: () => NOW });
const hook = (event, at, extra = {}) => normalizeClaudeEvent({ session_id: "s1", cwd: SHOP, hook_event_name: event, ...extra }, at);
const kindsOf = (store, since = 0) => store.journalSince(since).map(({ kind }) => kind);

test("keeps what is worth telling someone who was away, with no text at all", () => {
  const store = openStore();
  store.apply(hook("SessionStart", NOW));
  store.apply(hook("UserPromptSubmit", NOW + 1, { prompt: "minha senha" }));
  store.apply({ ...hook("PostToolUse", NOW + 2, { tool_name: "Bash" }), actionId: "tests-failed", subject: 2, work: { result: { isOk: false, passed: 8, failed: 2, command: "npm test segredo", failures: [] } } });
  store.apply(hook("PermissionRequest", NOW + 3, { tool_name: "Bash", tool_input: { command: "rm segredo" } }));
  store.apply(hook("PermissionRequest", NOW + 4, { tool_name: "Bash" }));
  store.apply(hook("Stop", NOW + 5, { last_assistant_message: "segredo" }));
  store.apply(hook("StopFailure", NOW + 6, { error: "segredo" }));
  store.apply(hook("SessionEnd", NOW + 7));
  const who = { agentKey: VERA, projectKey: SHOP };
  assert.deepEqual(store.journalSince(0), [
    { at: NOW + 2, ...who, kind: "tests", isOk: false, passed: 8, failed: 2 },
    { at: NOW + 3, ...who, kind: "request" },
    { at: NOW + 5, ...who, kind: "turn-finished" },
    { at: NOW + 6, ...who, kind: "error" },
    { at: NOW + 7, ...who, kind: "session-closed" },
  ]);
  assert.deepEqual(kindsOf(store, NOW + 6), ["error", "session-closed"]);
});

test("adds the cost up in stretches of five minutes for each project", () => {
  const store = openStore();
  store.apply(hook("SessionStart", NOW));
  const spend = (at, costUsd) => store.recordUsage({ sessionId: "s1", tokens: 1, costUsd, at });
  spend(NOW, 1);
  spend(NOW + 1_000, 1.25);
  spend(NOW + 2_000, 1.5);
  spend(NOW + 6 * MINUTE, 2.5);
  assert.deepEqual(store.journalSince(0).map(({ kind, costUsd, projectKey }) => [kind, costUsd, projectKey]), [["cost", 0.5, SHOP], ["cost", 1, SHOP]]);
});

test("forgets what is more than 48 hours old, and a closed room with all of its entries", () => {
  const store = openStore();
  store.apply(hook("Stop", NOW));
  store.apply(hook("Stop", NOW + 47 * HOUR));
  assert.equal(kindsOf(store).length, 2);
  store.sweep(NOW + 48 * HOUR + 1);
  assert.equal(kindsOf(store).length, 1);
  store.closeProject(SHOP);
  assert.deepEqual(kindsOf(store), []);
});

test("comes back from disk, whatever a damaged file has in it", () => {
  const store = openStore();
  store.apply(hook("Stop", NOW));
  const saved = JSON.parse(JSON.stringify(savedOfficeStateOf(store.snapshot())));
  assert.deepEqual(openStore(saved).journalSince(0), store.journalSince(0));
  const damaged = { ...saved, journal: [null, 3, { at: "x", kind: "error" }, { at: NOW, kind: "gossip", projectKey: SHOP }, { at: NOW, kind: "tests", projectKey: SHOP, agentKey: 4, passed: "many", text: "segredo" }] };
  assert.deepEqual(openStore(damaged).journalSince(0), [{ at: NOW, kind: "tests", projectKey: SHOP, isOk: false, passed: null, failed: null }]);
  assert.deepEqual(openStore({ ...saved, journal: "x" }).journalSince(0), []);
});

test("stays out of the state sent on every change, and is read by a paired page on its own route", async () => {
  const store = openStore();
  const none = { list: () => [], counts: () => ({}) };
  assert.ok(!("journal" in createPublicOfficeView({ store, decisions: none, outbox: none })()));

  const { server } = createOffice({ webDir: "/nonexistent", secretFile: processWideSecretFile() });
  const base = await listenOnFetchablePort(server);
  try {
    const { get } = await pairBrowser(base);
    const before = Date.now();
    await postActivity(base, "/events/claude", { session_id: "s1", cwd: SHOP, hook_event_name: "Stop" });
    const { entries } = await (await get(`/api/journal?since=${before}`)).json();
    assert.deepEqual(entries.map(({ kind, agentKey }) => [kind, agentKey]), [["turn-finished", VERA]]);
    assert.deepEqual(await (await get(`/api/journal?since=${before + HOUR}`)).json(), { entries: [] });
    assert.equal((await (await get("/api/journal?since=yesterday")).json()).entries.length, 1);
    assert.equal((await fetch(`${base}/api/journal`)).status, 401);
  } finally { server.closeAllConnections(); server.close(); }
});
