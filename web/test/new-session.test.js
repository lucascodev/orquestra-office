import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createNewSessionDialog } from "../scripts/app/new-session-dialog.js";
import { demoRecentSessions } from "../scripts/infra/demo/demo-recent-sessions.js";
import { renderRecentSessions } from "../scripts/view/office/recent-sessions-view.js";
import { clickOn, fakeDialogOf, fakeElement } from "./support/fake-element.js";

const FOLDER = "c:/projetos/loja";
const CLOSED = { id: "c1", title: "Frete <b>", gitBranch: "feat/frete", lastActiveAt: 1, isOpen: false };
const OPEN = { id: "o1", title: "Cupom", gitBranch: "", lastActiveAt: 1, isOpen: true };
const settled = () => new Promise((resolve) => setTimeout(resolve));

describe("recent sessions view", () => {
  it("lets a closed one be chosen, starts on a fresh one and escapes the titles", () => {
    const html = renderRecentSessions([CLOSED]);
    assert.match(html, /value="" checked/);
    assert.match(html, /value="c1">/);
    assert.match(html, /Frete &lt;b&gt;/);
    assert.match(html, /feat\/frete/);
    assert.equal(renderRecentSessions([]), "");
  });

  it("shows an open one without a choice, with a way to its sheet only when it is in the office", () => {
    const away = renderRecentSessions([{ ...OPEN, agentKey: null }]);
    assert.match(away, /aberta agora/);
    assert.ok(!away.includes('value="o1"') && !away.includes("data-see-agent"));
    assert.match(renderRecentSessions([{ ...OPEN, agentKey: "claude:o1" }]), /data-see-agent="claude:o1"/);
  });
});

function openDialog(control = {}) {
  const { dialog, parts } = fakeDialogOf((selector) => /data-[\w-]+|\w+/.exec(selector)[0]);
  const form = { ...dialog, ...fakeElement(), querySelector: dialog.querySelector, reset() {}, elements: { cwd: fakeElement(), prompt: fakeElement() } };
  parts.form = form;
  const calls = { opened: [], sent: [], seen: [] };
  const screen = createNewSessionDialog({
    dialog,
    control: {
      loadRecentSessions: async () => [CLOSED, OPEN],
      openSession: async (...args) => { calls.sent.push(args); return { session: { id: "run", sessionId: "c1" } }; },
      ...control,
    },
    hasAgent: (agentKey) => agentKey === "claude:o1",
    onSeeAgent: (agentKey) => calls.seen.push(agentKey),
    onOpened: (session) => calls.opened.push(session.id),
  });
  const choose = (id) => { form.elements.resume = { value: id }; parts["data-recent-sessions"].handlers.change(); };
  const submit = () => form.handlers.submit({ preventDefault() {} });
  return { screen, dialog, parts, form, calls, choose, submit };
}

describe("new session dialog", () => {
  it("goes on with the conversation chosen, and says so on the button", async () => {
    const { screen, dialog, parts, form, calls, choose, submit } = openDialog();
    screen.show(FOLDER);
    await settled();
    assert.equal(parts["data-recent-sessions"].hidden, false);
    assert.equal(parts.type.textContent, "Abrir sessão");
    choose("c1");
    assert.equal(parts.type.textContent, "Continuar conversa");
    assert.equal(parts["data-prompt-label"].textContent, "Próxima mensagem");
    form.elements.prompt.value = " siga ";
    await submit();
    assert.deepEqual(calls.sent, [[FOLDER, "siga", "c1"]]);
    assert.deepEqual(calls.opened, ["run"]);
    assert.equal(dialog.open, false);
  });

  it("opens a fresh one when none is chosen", async () => {
    const { screen, calls, choose, submit } = openDialog();
    screen.show(FOLDER);
    choose("");
    await submit();
    assert.equal(calls.sent[0][2], null);
  });

  it("shows why a session could not be opened and stays", async () => {
    const { screen, dialog, parts, submit } = openDialog({ openSession: async () => ({ error: "Ainda aberta" }) });
    screen.show(FOLDER);
    await submit();
    assert.deepEqual([parts.role.textContent, parts.role.hidden, dialog.open], ["Ainda aberta", false, true]);
  });

  it("leads from an open conversation to its agent", async () => {
    const { screen, dialog, parts, calls } = openDialog();
    screen.show(FOLDER);
    await settled();
    assert.match(parts["data-recent-sessions"].innerHTML, /data-see-agent="claude:o1"/);
    parts["data-recent-sessions"].handlers.click(clickOn("data-see-agent", { seeAgent: "claude:o1" }));
    assert.deepEqual([calls.seen, dialog.open], [["claude:o1"], false]);
  });

  it("never keeps the list of a folder under another one, even when the answers arrive out of order", async () => {
    const waiting = new Map();
    const { screen, parts, form } = openDialog({ loadRecentSessions: (folder) => new Promise((resolve) => waiting.set(folder, resolve)) });
    const recent = parts["data-recent-sessions"];
    screen.show(FOLDER);
    screen.show("c:/projetos/blog");
    waiting.get("c:/projetos/blog")([{ ...CLOSED, title: "Do blog" }]);
    waiting.get(FOLDER)([CLOSED]);
    await settled();
    assert.match(recent.innerHTML, /Do blog/);
    form.elements.cwd.value = "c:/projetos/bl";
    form.elements.cwd.handlers.input();
    assert.deepEqual([recent.innerHTML, recent.hidden], ["", true]);
  });

  it("shows no list when the runner does not have one", async () => {
    for (const loadRecentSessions of [async () => null, async () => { throw new Error("offline"); }]) {
      const { screen, parts } = openDialog({ loadRecentSessions });
      screen.show(FOLDER);
      await settled();
      assert.equal(parts["data-recent-sessions"].hidden, true);
    }
  });
});

describe("demo recent sessions", () => {
  it("come from the folder asked for, dated from now", () => {
    const now = Date.UTC(2026, 11, 1);
    const sessions = demoRecentSessions("c:/projetos/orquestra", now);
    assert.ok(sessions.some(({ isOpen }) => isOpen) && sessions.some(({ isOpen }) => !isOpen));
    assert.ok(sessions.every(({ lastActiveAt }) => lastActiveAt < now));
    assert.deepEqual(demoRecentSessions("c:/outra", now), []);
  });
});
