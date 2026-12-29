import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { createMcpServer } from "../mcp/lib/mcp-server.mjs";
import { MEMORY_TOOL_DEFINITIONS, createMemoryTools } from "../mcp/lib/memory-tools.mjs";
import { OfficeUnavailableError, authorizationIn, createOfficeClient } from "../mcp/lib/office-client.mjs";
import { canLookUpGitSafely, projectRootOf, workingFolderOf } from "../mcp/lib/project-root.mjs";

const SERVER = fileURLToPath(new URL("../mcp/memory-server.mjs", import.meta.url));
const NOTE = { id: "n1", title: "Deploy", text: "Usa make deploy", tags: ["ops"], isPinned: true };

function toolsAnswering(answers, { calls = [] } = {}) {
  const post = async (path, payload) => {
    calls.push({ path, payload });
    const answer = answers[path];
    if (answer instanceof Error) throw answer;
    return answer;
  };
  return createMemoryTools({ post, projectRoot: () => "C:/projects/loja" });
}

const call = (tools, name, args) => tools.find((tool) => tool.definition.name === name).call(args);

test("the handshake echoes the protocol version asked, offers tools and lists the three memory tools", async () => {
  const answer = createMcpServer({ tools: toolsAnswering({}), instructions: "use a memória" });
  const init = await answer({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-11-25", capabilities: {} } });
  assert.deepEqual([init.result.protocolVersion, init.result.capabilities, init.result.instructions], ["2025-11-25", { tools: {} }, "use a memória"]);
  assert.equal(await answer({ jsonrpc: "2.0", method: "notifications/initialized" }), null);
  const listed = await answer({ jsonrpc: "2.0", id: 2, method: "tools/list" });
  assert.deepEqual(listed.result.tools.map((tool) => tool.name), ["memoria_buscar", "memoria_salvar", "memoria_esquecer"]);
  assert.deepEqual((await answer({ jsonrpc: "2.0", id: 3, method: "ping" })).result, {});
});

test("an unknown method, an unknown tool or a message that is not JSON-RPC gets an error, not a crash", async () => {
  const answer = createMcpServer({ tools: toolsAnswering({}) });
  assert.equal((await answer({ jsonrpc: "2.0", id: 1, method: "resources/list" })).error.code, -32601);
  assert.equal((await answer({ jsonrpc: "2.0", id: 2, method: "tools/call", params: { name: "rm" } })).error.code, -32602);
  assert.equal((await answer({ id: 3, method: "ping" })).error.code, -32600);
});

test("saving sends the note with the session's project and answers with its id", async () => {
  const calls = [];
  const tools = toolsAnswering({ "/mod/memory/save": { status: 200, body: { note: NOTE } } }, { calls });
  const saved = await call(tools, "memoria_salvar", { titulo: "Deploy", texto: "Usa make deploy", tags: ["ops"], fixar: true });
  assert.deepEqual(saved, { text: "Nota salva: [n1] Deploy" });
  assert.deepEqual(calls[0], { path: "/mod/memory/save", payload: { project_root: "C:/projects/loja", title: "Deploy", text: "Usa make deploy", tags: ["ops"], pinned: true } });
});

test("a search lists each note with its id, pin and tags, and says when nothing matched", async () => {
  const found = await call(toolsAnswering({ "/mod/memory/search": { status: 200, body: { notes: [NOTE] } } }), "memoria_buscar", { consulta: "deploy" });
  assert.equal(found.text, "- [n1] Deploy (fixada) #ops\n  Usa make deploy");
  const none = await call(toolsAnswering({ "/mod/memory/search": { status: 200, body: { notes: [] } } }), "memoria_buscar", {});
  assert.equal(none.text, "Nenhuma nota encontrada na memória deste projeto.");
});

test("a search marks the notes Claude Code keeps by itself, which have no id to forget, and cuts the long ones", async () => {
  const kept = { ...NOTE, id: "claude/c--projects-loja/deploy.md", source: "claude", isPinned: false, tags: [], text: "x".repeat(9_000) };
  const { text } = await call(toolsAnswering({ "/mod/memory/search": { status: 200, body: { notes: [kept] } } }), "memoria_buscar", {});
  assert.match(text, /^- \[memória do Claude Code\] Deploy\n/);
  assert.ok(!text.includes("claude/c--projects-loja"));
  assert.match(text, /continua no arquivo da nota\)$/);
  assert.ok(text.length < 4_200);
});

test("saving without saying whether to pin leaves the pin to the office", async () => {
  const calls = [];
  const tools = toolsAnswering({ "/mod/memory/save": { status: 200, body: { note: NOTE } } }, { calls });
  await call(tools, "memoria_salvar", { titulo: "Deploy", texto: "Usa make deploy" });
  await call(tools, "memoria_salvar", { titulo: "Deploy", texto: "Usa make deploy", fixar: false });
  assert.deepEqual(calls.map(({ payload }) => payload.pinned), [undefined, false]);
});

test("the office's refusals and a closed office come back as tool errors the agent can read", async () => {
  const full = await call(toolsAnswering({ "/mod/memory/save": { status: 409, body: {} } }), "memoria_salvar", { titulo: "x", texto: "y" });
  assert.deepEqual([full.isError, /cheia/.test(full.text)], [true, true]);
  const missing = await call(toolsAnswering({ "/mod/memory/forget": { status: 404, body: {} } }), "memoria_esquecer", { id: "n9" });
  assert.match(missing.text, /não existe/);
  const closed = await call(toolsAnswering({ "/mod/memory/search": new OfficeUnavailableError("down") }), "memoria_buscar", {});
  assert.deepEqual([closed.isError, /não respondeu/.test(closed.text)], [true, true]);
});

test("forgetting and saving are marked as such for the client, searching as read only", () => {
  assert.equal(MEMORY_TOOL_DEFINITIONS.search.annotations.readOnlyHint, true);
  assert.equal(MEMORY_TOOL_DEFINITIONS.forget.annotations.destructiveHint, true);
  assert.deepEqual(MEMORY_TOOL_DEFINITIONS.save.inputSchema.required, ["titulo", "texto"]);
});

test("the token comes from the office's header file, and without it the office counts as unavailable", async (t) => {
  const home = mkdtempSync(join(tmpdir(), "office-mod-home-"));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  assert.equal(await authorizationIn(home), null);
  await assert.rejects(createOfficeClient({ home, fetchImpl: async () => { throw new Error("never called"); } })("/mod/memory/search", {}), OfficeUnavailableError);

  mkdirSync(join(home, ".orquestra-office"));
  writeFileSync(join(home, ".orquestra-office", "activity.header"), "Authorization: Bearer abc_123\n");
  const sent = [];
  const post = createOfficeClient({ home, fetchImpl: async (url, init) => { sent.push({ url, init }); return new Response('{"notes":[]}', { status: 200 }); } });
  assert.deepEqual(await post("/mod/memory/search", { query: "x" }), { status: 200, body: { notes: [] } });
  assert.equal(sent[0].url, "http://127.0.0.1:8420/mod/memory/search");
  assert.equal(sent[0].init.headers.Authorization, "Bearer abc_123");
  assert.equal(sent[0].init.redirect, "error");
});

test("the project is the repository's main folder, and the folder itself outside a repository or without safe git", () => {
  const runGit = () => "C:/projects/loja/.git\n";
  assert.equal(projectRootOf("C:/projects/loja-wt/feature", { runGit }), "C:/projects/loja");
  assert.equal(projectRootOf("C:/tmp/x", { runGit: () => { throw new Error("not a repo"); } }), "C:/tmp/x");
  assert.equal(projectRootOf("C:/tmp/x", { canUseGit: false, runGit }), "C:/tmp/x");
  assert.equal(canLookUpGitSafely({ platform: "win32", libuvVersion: "1.47.0" }), false);
  assert.equal(canLookUpGitSafely({ platform: "win32", libuvVersion: "1.48.0" }), true);
  assert.equal(workingFolderOf({ projectDir: "${CLAUDE_PROJECT_DIR}", cwd: "C:/here" }), "C:/here");
  assert.equal(workingFolderOf({ projectDir: "C:/projects/loja", cwd: "C:/here" }), "C:/projects/loja");
});

test("the server speaks MCP over stdio, one JSON object per line, with nothing else on stdout", async (t) => {
  const child = spawn(process.execPath, [SERVER], { stdio: ["pipe", "pipe", "pipe"], env: { PATH: process.env.PATH, SystemRoot: process.env.SystemRoot, HOME: tmpdir(), USERPROFILE: tmpdir() } });
  t.after(() => child.kill());
  const lines = [];
  child.stdout.setEncoding("utf8");
  const answered = new Promise((resolve) => {
    let buffer = "";
    child.stdout.on("data", (chunk) => {
      buffer += chunk;
      const parts = buffer.split("\n");
      buffer = parts.pop();
      lines.push(...parts.filter(Boolean));
      if (lines.length >= 3) resolve();
    });
  });
  for (const message of [
    { jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "test", version: "1" } } },
    { jsonrpc: "2.0", method: "notifications/initialized" },
    { jsonrpc: "2.0", id: 2, method: "tools/list" },
  ]) child.stdin.write(`${JSON.stringify(message)}\n`);
  child.stdin.write("not json\n");
  await answered;
  // Answers are matched by id, as JSON-RPC allows them in any order.
  const answers = lines.map((line) => JSON.parse(line));
  const byId = (id) => answers.find((message) => message.id === id);
  const [init, list, parseError] = [byId(1), byId(2), byId(null)];
  assert.equal(init.result.serverInfo.name, "orquestra-office-memoria");
  assert.equal(list.result.tools.length, 3);
  assert.equal(parseError.error.code, -32700);
});
