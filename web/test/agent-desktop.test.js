import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createAgentScreens } from "../scripts/app/agent-screens.js";
import { ROOM_LIGHTS } from "../scripts/data/headquarters-daylight.js";
import { agentDesktop, WINDOW } from "../scripts/domain/desktop/agent-desktop.js";
import { browserVisit, pageNameOf } from "../scripts/domain/desktop/browser-visit.js";
import { LINE, terminalLines } from "../scripts/domain/desktop/terminal-lines.js";
import { layoutHeadquarters } from "../scripts/domain/headquarters/headquarters-layout.js";
import { clockAt } from "../scripts/domain/shared/local-time.js";
import { DESKTOP_SIZE, paintDesktop } from "../scripts/view/office/desktop-painter.js";

const command = (detail, more = {}) => ({ kind: "tool", toolName: "Bash", summaryId: "run-command", subject: null, detail, result: "ok", ...more });
const search = { kind: "tool", toolName: "WebSearch", summaryId: "search-web", subject: null, detail: "css subgrid suporte" };
const page = { kind: "tool", toolName: "WebFetch", summaryId: "open-page", subject: null, detail: "https://exemplo.dev/guia/css-subgrid.html" };
const browserTool = (tool, detail) => ({ kind: "tool", toolName: `mcp__playwright__${tool}`, summaryId: "mcp-action", subject: null, detail });
const edit = { kind: "tool", toolName: "Edit", summaryId: "edit-file", subject: "src/a.js", detail: "- const a = 1;\n+ const a = 2;" };
const read = { kind: "tool", toolName: "Read", summaryId: "read-file", subject: "README.md", detail: "" };
const agent = (more) => ({ key: "a", name: "Júlia", status: "working", activity: "terminal", actionId: "running", subject: "npm", log: [], ...more });
const windowOf = (more, entries) => agentDesktop(agent(more), { projectName: "Loja Online", entries })?.window;

describe("the terminal of an agent", () => {
  it("shows the commands it ran and the end of what they said, without color codes", () => {
    const output = ["um", "dois", "três", "quatro", "cinco", "\u001b[32mseis\u001b[0m"].join("\n");
    assert.deepEqual(terminalLines({ entries: [command("cd C:/projetos/loja && S=C:/tmp; npm test", { output })] }), [
      { tone: LINE.COMMAND, text: "npm test" }, ...["dois", "três", "quatro", "cinco", "seis"].map((text) => ({ tone: LINE.OUTPUT, text })),
    ]);
  });

  it("shows a command from its first program on, all of it in one line", () => {
    const shown = (detail) => terminalLines({ entries: [command(detail)] })[0].text;
    assert.equal(shown("cd C:/projetos/loja\nL=/tmp/a.log\nexport CI=1; cargo test -p desktop > $L 2>&1 | tail -4"), "export CI=1; cargo test -p desktop > $L 2>&1 | tail -4");
    assert.equal(shown("S=C:/tmp"), "S=C:/tmp");
  });

  it("tells a failure, what was asked, what was looked up and the answer, with no Markdown marks", () => {
    const lines = terminalLines({ entries: [
      { kind: "prompt", text: "Arruma o frete\npor favor" }, search, command("npm test", { result: "failed", output: "saída qualquer" }), { kind: "reply", text: "## Pronto\n\nO **frete** usa `round`." },
    ] });
    assert.deepEqual(lines.map(({ tone }) => tone), [LINE.ASKED, LINE.TOOL, LINE.COMMAND, LINE.OUTPUT, LINE.BAD, LINE.REPLY, LINE.REPLY]);
    assert.equal(lines[4].text, "[exit 1]");
    assert.ok(lines[1].text.includes("css subgrid suporte"));
    assert.deepEqual(lines.slice(5).map(({ text }) => text), ["Pronto", "O frete usa round."]);
  });

  it("tells what the office saw while the history was not read", () => {
    const log = [{ actionId: "reading", subject: "README.md" }, { actionId: "running", subject: "npm" }];
    assert.deepEqual(terminalLines({ entries: null, log }), [{ tone: LINE.TOOL, text: "lendo README.md" }, { tone: LINE.COMMAND, text: "rodando npm" }]);
    assert.deepEqual(terminalLines({ entries: null }), []);
  });
});

describe("the computer of an agent", () => {
  it("is off for whoever has nothing to do", () => {
    for (const status of ["idle", "break", "blocked"]) assert.equal(agentDesktop(agent({ status }), { projectName: "loja" }), null);
  });

  it("writes the user and the folder as a Linux machine does", () => {
    const { user, folder } = agentDesktop(agent(), { projectName: "Loja Online!" });
    assert.deepEqual([user, folder], ["julia", "loja-online"]);
    assert.equal(agentDesktop(agent({ name: "日本" }), { projectName: "" }).user, "agente");
  });

  it("opens a browser on the search or the page, also when the browser is a tool of a server", () => {
    const web = { status: "reviewing", activity: "web" };
    assert.deepEqual(windowOf(web, [page, search]), { kind: WINDOW.BROWSER, query: "css subgrid suporte", address: null });
    assert.deepEqual(windowOf(web, [search, page]), { kind: WINDOW.BROWSER, query: null, address: page.detail });
    assert.deepEqual(windowOf(web, null), { kind: WINDOW.BROWSER, query: null, address: null });
    const clicking = [browserTool("browser_navigate", '{"url":"http://localhost:3000/loja"}'), browserTool("browser_click", '{"ref":"e3"}')];
    assert.equal(windowOf({ activity: "editing", actionId: "using-connector" }, clicking).address, "http://localhost:3000/loja");
    assert.equal(windowOf({ activity: "editing", actionId: "using-connector" }, [{ kind: "tool", toolName: "mcp__notion__search", detail: "{}" }]), null);
    assert.deepEqual(browserVisit([]), { query: null, address: null });
    assert.deepEqual([pageNameOf(page.detail), pageNameOf("nada")], [{ site: "exemplo.dev", title: "css subgrid" }, { site: "nada", title: "nada" }]);
  });

  it("opens the change, the file, the list or the question it is on", () => {
    assert.deepEqual(windowOf({ activity: "editing" }, [edit]), { kind: WINDOW.EDITOR, file: "src/a.js", lines: [{ kind: "del", text: "const a = 1;" }, { kind: "add", text: "const a = 2;" }] });
    assert.deepEqual(windowOf({ activity: "editing", subject: "b.js" }, null), { kind: WINDOW.EDITOR, file: "b.js", lines: [] });
    assert.deepEqual(windowOf({ status: "reviewing", activity: "reading" }, [read]), { kind: WINDOW.READER, file: "README.md" });
    assert.equal(windowOf({ status: "reviewing", activity: "reading", subject: null }, [command("ls")]), null);
    assert.deepEqual(windowOf({ activity: "planning", checklist: { items: [{ id: "1", text: "Testar", status: "pending" }] } }, []), { kind: WINDOW.CHECKLIST, items: [{ text: "Testar", status: "pending" }] });
    assert.equal(windowOf({ activity: "thinking" }, []), null);
    assert.equal(windowOf({ activity: "failed", actionId: "tool-failed" }, []).kind, WINDOW.FAILED);
    const asking = windowOf({ status: "needs_you", actionId: "permission-requested", subject: "Bash" }, [search]);
    assert.deepEqual([asking.kind, asking.asksPermission, asking.text], [WINDOW.WAITING, true, "pede permissão para usar Bash"]);
  });
});

// Records what is written; a letter is as wide as half its size, close to the fonts of the page.
function fakeContext() {
  const written = [];
  const state = { font: "" };
  const measureText = (text) => ({ width: text.length * (Number(/(\d+)px/.exec(state.font)?.[1]) || 10) * 0.55 });
  const target = { written, measureText, fillText: (text, x, y) => written.push({ text, x, y }), createLinearGradient: () => ({ addColorStop() {} }) };
  return new Proxy(target, {
    get: (from, name) => from[name] ?? state[name] ?? (() => {}),
    set: (_, name, value) => { state[name] = value; return true; },
  });
}

describe("the picture of the computer", () => {
  const paint = (desktop, motion) => {
    const ctx = fakeContext();
    paintDesktop(ctx, desktop, { clock: "09:05", accent: "#ffffff", seconds: 1, sinceChange: Infinity, ...motion });
    return ctx.written.map(({ text }) => text);
  };
  const desktopOf = (more, entries) => agentDesktop(agent(more), { projectName: "loja", entries });
  const EVERY_DESKTOP = [
    desktopOf({}, [command("npm test", { output: "ok" })]), desktopOf({ activity: "web" }, [search]), desktopOf({ activity: "web" }, [page]), desktopOf({ activity: "web" }, null),
    desktopOf({ activity: "editing" }, [edit]), desktopOf({ activity: "editing", subject: null }, null), desktopOf({ activity: "reading" }, [read]), desktopOf({ activity: "failed" }, []),
    desktopOf({ activity: "planning", checklist: { items: [{ text: "Testar", status: "in_progress" }] } }, []), desktopOf({ status: "waiting" }, []),
  ];

  it("has the hour, the terminal and the window for every kind of work, moving or still", () => {
    for (const desktop of EVERY_DESKTOP) {
      for (const motion of [{ seconds: null }, { sinceChange: 0 }, { sinceChange: 3 }, { sinceChange: 600 }]) {
        const written = paint(desktop, motion);
        assert.ok(written.includes("09:05") && written.includes("julia@orquestra: ~/loja"), JSON.stringify(desktop.window));
      }
    }
  });

  it("types the newest command and the search letter by letter", () => {
    const [terminal, searching] = EVERY_DESKTOP;
    const typing = desktopOf({}, [command("npm run build")]);
    assert.ok(!paint(typing, { sinceChange: 0.4 }).includes("npm run build") && paint(typing).includes("npm run build"));
    assert.ok(paint(terminal).includes("npm test"));
    assert.ok(paint(searching, { sinceChange: 0.4 }).some((text) => text.startsWith("css") && text.length < search.detail.length));
  });

  it("writes nothing outside the screen", () => {
    for (const desktop of EVERY_DESKTOP) {
      const ctx = fakeContext();
      paintDesktop(ctx, desktop, { clock: "09:05", accent: "#ffffff", seconds: 2, sinceChange: 2 });
      assert.ok(ctx.written.every(({ x }) => x >= 0 && x <= DESKTOP_SIZE.width));
    }
  });
});

describe("the histories read for the computers", () => {
  const settled = () => new Promise((resolve) => { setImmediate(resolve); });

  it("are only those of the agents looked at, once per change, and keep the screen when the office does not answer", async () => {
    let shown = agent({ updatedAt: 1 });
    let fails = false;
    const asked = [];
    let reads = 0;
    const loadHistory = async ({ key }) => {
      asked.push(key);
      if (fails) throw new Error("offline");
      return [command("npm test")];
    };
    const screens = createAgentScreens({ agentOf: (key) => (key === "a" && shown ? { agent: shown, project: { name: "loja" } } : null), loadHistory, onRead: () => { reads += 1; } });
    const before = screens.desktopOf("a");
    assert.equal(screens.desktopOf("a"), before);
    screens.look(["a", "gone"]);
    await settled();
    assert.deepEqual([asked, reads], [["a"], 1]);
    assert.equal(screens.desktopOf("a").lines[0].text, "npm test");
    screens.look(["a"]);
    assert.equal(asked.length, 1);

    shown = agent({ updatedAt: 2 });
    fails = true;
    const kept = screens.desktopOf("a");
    screens.look(["a"]);
    await settled();
    assert.equal(screens.desktopOf("a"), kept);
    shown = null;
    assert.equal(screens.desktopOf("a"), null);
  });
});

describe("the clock and the lamps", () => {
  it("reads the hour with two digits", () => assert.deepEqual([clockAt(9 * 3_600 + 5 * 60 + 59), clockAt(0)], ["09:05", "00:00"]));

  it("lights every room of the plan", () => {
    assert.deepEqual(Object.keys(ROOM_LIGHTS).sort(), layoutHeadquarters({}).areas.map(({ id }) => id).sort());
  });
});
