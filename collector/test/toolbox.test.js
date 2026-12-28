import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createOffice } from "../src/composition.js";
import { createReadToolbox } from "../src/toolbox/application/read-toolbox.js";
import { createRecordToolbox } from "../src/toolbox/application/record-toolbox.js";
import { createToolboxBook } from "../src/toolbox/domain/toolbox-book.js";
import { TOOLBOX_ITEM_LIMIT, toolboxItemsFrom } from "../src/toolbox/domain/toolbox-items.js";
import { createToolboxFile } from "../src/toolbox/infra/toolbox-file.js";
import { postActivity } from "./support/hook-client.js";
import { listenOnFetchablePort } from "./support/listen-on-fetchable-port.js";
import { processWideSecretFile } from "./support/office-secret.js";
import { pairBrowser } from "./support/panel-client.js";

const ROOT = "C:\\projects\\loja";
const KEY = "c:/projects/loja";
const NOW = 1_800_000_000_000;

const reviewer = { kind: "agent", name: "code-reviewer", description: "Reviews the diff.", origin: "project", from: ".claude/agents" };
const deploy = { kind: "skill", name: "deploy", description: "Ships the build.", origin: "user", from: ".claude/skills" };
const palette = { kind: "skill", name: "palette", description: "Picks the colours.", origin: "plugin", from: "drawing" };

test("keeps of each item only what the office shows, cut to size, and drops what is not an agent or a skill", () => {
  const items = toolboxItemsFrom([
    { ...reviewer, instructions: "never kept", description: `  ${"x".repeat(1_500)}\n` },
    { ...deploy, name: "  deploy\u0000  ", from: 7 },
    { ...deploy, kind: "command" },
    { ...deploy, origin: "elsewhere" },
    { ...deploy, name: "" },
    null,
    "deploy",
  ]);

  assert.deepEqual(items.map(({ name }) => name), ["code-reviewer", "deploy"]);
  assert.deepEqual(Object.keys(items[0]), ["kind", "name", "description", "origin", "from"]);
  assert.equal(items[0].description.length, 1_200);
  assert.equal(items[1].from, "");
  assert.deepEqual(toolboxItemsFrom("not a list"), []);
  assert.equal(toolboxItemsFrom(Array.from({ length: TOOLBOX_ITEM_LIMIT + 50 }, () => deploy)).length, TOOLBOX_ITEM_LIMIT);
});

function bookWith(rooms) {
  const book = createToolboxBook();
  const isOpenRoom = (key) => rooms.has(key);
  const record = createRecordToolbox({ book, isOpenRoom, now: () => NOW });
  const read = createReadToolbox({ book, projectNameOf: (key) => rooms.get(key) ?? null });
  return { book, record, read };
}

test("a report is kept under the project's key: its own items per room, the shared ones once", () => {
  const { record, read } = bookWith(new Map([[KEY, "loja"], ["c:/projects/jogo", "jogo"]]));

  record({ projectRoot: ROOT, toolbox: { project: [reviewer], shared: [deploy] } });
  record({ projectRoot: "C:\\projects\\jogo\\", toolbox: { project: [], shared: [deploy, palette] } });

  assert.deepEqual(read(), {
    shared: { updatedAt: NOW, items: [deploy, palette] },
    projects: [{ key: KEY, name: "loja", updatedAt: NOW, items: [reviewer] }, { key: "c:/projects/jogo", name: "jogo", updatedAt: NOW, items: [] }],
  });
});

test("a room the office no longer has loses its list, and a report without a folder or a list is ignored", () => {
  const rooms = new Map([[KEY, "loja"]]);
  const { book, record, read } = bookWith(rooms);

  record({ projectRoot: ROOT, toolbox: { project: [reviewer], shared: [] } });
  record({ projectRoot: "  ", toolbox: { project: [reviewer], shared: [] } });
  record({ projectRoot: ROOT, toolbox: null });
  record({ projectRoot: undefined, toolbox: { project: [], shared: [] } });
  assert.deepEqual(read().projects.map(({ key }) => key), [KEY]);

  rooms.clear();
  rooms.set("c:/projects/jogo", "jogo");
  record({ projectRoot: "C:\\projects\\jogo", toolbox: { project: [], shared: [] } });
  assert.deepEqual(Object.keys(book.snapshot().projects), ["c:/projects/jogo"]);
});

test("what was saved comes back, and a file someone edited is read through the same rules", (t) => {
  const dataDir = mkdtempSync(join(tmpdir(), "office-toolbox-"));
  t.after(() => rmSync(dataDir, { recursive: true, force: true }));
  const file = createToolboxFile(dataDir);
  const { book, record } = bookWith(new Map([[KEY, "loja"]]));
  record({ projectRoot: ROOT, toolbox: { project: [reviewer], shared: [deploy] } });
  file.saveNow(book.snapshot());

  const restored = createToolboxBook({ saved: file.load() });
  assert.deepEqual(restored.snapshot(), book.snapshot());

  const edited = createToolboxBook({ saved: { shared: { updatedAt: "soon", items: [{ ...deploy, kind: "virus" }] }, projects: { [KEY]: { items: "none" } } } });
  assert.deepEqual(edited.snapshot(), { shared: { updatedAt: 0, items: [] }, projects: { [KEY]: { updatedAt: 0, items: [] } } });
});

async function withOffice(run) {
  const { server } = createOffice({ webDir: "/nonexistent", secretFile: processWideSecretFile() });
  const base = await listenOnFetchablePort(server);
  try {
    const { cookie } = await pairBrowser(base);
    await run(base, (path) => fetch(`${base}${path}`, { headers: { Cookie: cookie } }));
  } finally { server.closeAllConnections(); server.close(); }
}

test("the hook's report reaches the paired page, and neither side works without its credential", () => withOffice(async (base, get) => {
  await postActivity(base, "/events/claude", { session_id: "s1", hook_event_name: "SessionStart", cwd: ROOT, office: { repoRoot: ROOT, team: [] } });
  const reported = await postActivity(base, "/events/toolbox", { projectRoot: ROOT, toolbox: { project: [reviewer], shared: [deploy] } });
  assert.equal(reported.status, 200);

  const listed = await (await get("/api/toolbox")).json();
  assert.deepEqual(listed.shared.items, [deploy]);
  assert.deepEqual(listed.projects.map(({ key, name, items }) => ({ key, name, items })), [{ key: KEY, name: "loja", items: [reviewer] }]);

  // Without the token a report is answered like one from a hook older than the secret, and changes nothing.
  await fetch(`${base}/events/toolbox`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ projectRoot: ROOT, toolbox: { project: [], shared: [] } }) });
  assert.deepEqual((await (await get("/api/toolbox")).json()).shared.items, [deploy]);
  assert.equal((await fetch(`${base}/api/toolbox`)).status, 401);
}));
