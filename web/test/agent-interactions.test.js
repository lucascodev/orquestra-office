import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { confettiPieceAt } from "../scripts/domain/ambient/confetti.js";
import { TEST_REACTION_MS, testOutcomeOf, testReactionAt } from "../scripts/domain/behavior/test-reaction.js";
import { besideTag } from "../scripts/domain/camera/beside-tag.js";
import { pressOn } from "../scripts/domain/camera/repeated-press.js";
import { pageShortcutFor, shortcutTarget } from "../scripts/domain/office/page-shortcuts.js";
import { NO_WORK_SIGNAL } from "../scripts/domain/work-signals/agent-work-signal.js";
import { renderAgentPeek } from "../scripts/view/hud/agent-peek-view.js";
import { renderShortcuts } from "../scripts/view/hud/shortcuts-view.js";

const NOW = 1_800_000_000_000;

describe("reaction to the tests", () => {
  const agentWith = (lastRun) => ({ key: "a", tests: { lastRun } });

  it("cheers a round that passed and winces at one that failed, for a few seconds after it ended", () => {
    const passed = testOutcomeOf(agentWith({ isOk: true, passed: 3, finishedAt: NOW }));
    const failed = testOutcomeOf(agentWith({ isOk: false, failed: 1, finishedAt: NOW }));
    assert.deepEqual(testReactionAt(passed, NOW + 1_500), { id: "cheering", runAt: NOW, elapsedSeconds: 1.5 });
    assert.equal(testReactionAt(failed, NOW).id, "wincing");
    assert.equal(testReactionAt(passed, NOW + TEST_REACTION_MS), null);
  });

  it("does nothing without a round, without the time it ended, or before that time", () => {
    assert.equal(testOutcomeOf({ key: "a" }), null);
    assert.equal(testOutcomeOf(agentWith({ isOk: true })), null);
    assert.equal(testReactionAt(null, NOW), null);
    assert.equal(testReactionAt({ isOk: true, finishedAt: NOW }, NOW - 1), null);
  });
});

describe("confetti", () => {
  const pieces = (seconds) => Array.from({ length: 40 }, (_, piece) => confettiPieceAt("burst", piece, seconds));

  it("flies up, comes down to the floor and is gone before the reaction ends", () => {
    const start = pieces(0);
    assert.ok(pieces(0.4).every((piece, index) => piece.y > start[index].y));
    assert.ok(pieces(3).filter(Boolean).every((piece) => piece.y >= 0.03));
    assert.deepEqual(pieces(TEST_REACTION_MS / 1_000).filter(Boolean), []);
  });

  it("draws the same burst for the same moment", () => {
    assert.deepEqual(pieces(1.2), pieces(1.2));
    assert.equal(confettiPieceAt("burst", 0, -1), null);
  });
});

describe("double click on the map", () => {
  const first = pressOn({ key: "ana", at: { x: 100, y: 100 }, now: 0 }, null);

  it("means the agent of the first click even if the second hits something else on the same spot", () => {
    const second = pressOn({ key: "bia", at: { x: 102, y: 100 }, now: 250 }, first);
    assert.deepEqual([second.key, second.isRepeated], ["ana", true]);
    assert.equal(pressOn({ key: null, at: { x: 100, y: 100 }, now: 250 }, first).key, "ana");
  });

  it("is another click when it comes late, lands elsewhere or the first one hit nobody", () => {
    assert.equal(pressOn({ key: "bia", at: { x: 100, y: 100 }, now: 900 }, first).isRepeated, false);
    assert.equal(pressOn({ key: "bia", at: { x: 140, y: 100 }, now: 250 }, first).key, "bia");
    const onTheFloor = pressOn({ key: null, at: { x: 100, y: 100 }, now: 0 }, null);
    assert.deepEqual(pressOn({ key: "bia", at: { x: 100, y: 100 }, now: 250 }, onTheFloor).isRepeated, false);
  });

  it("never repeats a tag pressed with the keyboard, which has no point", () => {
    assert.equal(pressOn({ key: "ana", at: null, now: 100 }, first).isRepeated, false);
  });
});

describe("page shortcuts", () => {
  const press = (key, more = {}) => pageShortcutFor({ key, hasModifier: false, isTyping: false, isDialogOpen: false, ...more });

  it("knows its four keys, whatever the case, and no other", () => {
    assert.deepEqual(["p", "F", "t", "?"].map((key) => press(key)), ["request", "follow", "write", "help"]);
    assert.deepEqual(["a", "n", "Enter", "constructor"].map((key) => press(key)), [null, null, null, null]);
  });

  it("stays out of the way of typing, of the browser's own shortcuts and of an open dialog", () => {
    assert.equal(press("p", { isTyping: true }), null);
    assert.equal(press("f", { hasModifier: true }), null);
    assert.equal(press("t", { isDialogOpen: true }), null);
  });

  it("is about the agent under the mouse first, then the open sheet, then the one followed", () => {
    assert.equal(shortcutTarget({ peekedKey: "ana", openKey: "bia", followedKey: "caio" }), "ana");
    assert.equal(shortcutTarget({ peekedKey: null, openKey: "bia", followedKey: "caio" }), "bia");
    assert.equal(shortcutTarget({ peekedKey: null, openKey: null, followedKey: "caio" }), "caio");
    assert.equal(shortcutTarget({ peekedKey: null, openKey: null, followedKey: undefined }), null);
  });

  it("lists every page key in the help", () => {
    const html = renderShortcuts();
    for (const key of ["P", "F", "T", "?"]) assert.ok(html.includes(`<kbd>${key}</kbd>`), key);
  });
});

describe("card beside the agent under the mouse", () => {
  const VIEWPORT = { width: 1000, height: 700 };
  const CARD = { width: 240, height: 160 };

  it("goes to the right of the tag, to the left when it would not fit, and stays inside the window", () => {
    assert.deepEqual(besideTag({ left: 300, right: 380, top: 200 }, CARD, VIEWPORT), { left: 390, top: 200 });
    assert.deepEqual(besideTag({ left: 900, right: 980, top: 200 }, CARD, VIEWPORT), { left: 650, top: 200 });
    assert.equal(besideTag({ left: 300, right: 380, top: 690 }, CARD, VIEWPORT).top, 532);
    assert.equal(besideTag({ left: 100, right: 900, top: 10 }, CARD, VIEWPORT).left, 8);
  });

  it("says who, what now, the signal and the queue, and escapes what came from outside", () => {
    const agent = { key: "a", name: "Ana", label: "<b>dev</b>", status: "working", action: "editando app.js", task: "Corrigir <login>" };
    const html = renderAgentPeek(agent, { projectName: "loja", signal: { kind: "tests-failed", icon: "✕", text: "2 falharam" }, queued: 1 });
    for (const text of ["Ana", "&lt;b&gt;dev&lt;/b&gt; · loja", "Trabalhando", "editando app.js", "Corrigir &lt;login&gt;", "2 falharam", "1 na fila"]) assert.ok(html.includes(text), text);
    const quiet = renderAgentPeek({ key: "a", name: "Ana", status: "idle" }, { projectName: "loja", signal: NO_WORK_SIGNAL, queued: 0 });
    assert.ok(!quiet.includes("hq-peek-signal") && !quiet.includes("na fila"));
  });
});
