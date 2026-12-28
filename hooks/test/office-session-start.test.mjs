import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHmac } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { fakeHome } from "./support/fake-home.mjs";
import { startFakeOffice } from "./support/fake-office.mjs";
import { BASE_ENV, THROWAWAY_SECRET, requestedUrls, runHookScript, runRecordingFetch } from "./support/run-hook-script.mjs";
import { parseSecret } from "../lib/office-secret.mjs";
import { NONCE_HEADER, SIGNATURE_HEADER, bodyHashOf, responseMessage, signatureHeaderOf } from "../lib/signed-message.mjs";

const SCRIPT = "office-session-start.mjs";
const UNREACHABLE_OFFICE = "http://127.0.0.1:1";
const DEFAULT_REPORT = "http://127.0.0.1:8420/events/claude";
const SIDE_REPORTS = ["/events/library", "/events/toolbox"];
const DEFAULT_SIDE_REPORTS = SIDE_REPORTS.map((path) => `http://127.0.0.1:8420${path}`);
// The session's own report, then the ones the processes left running send, in either order.
const EVERY_REPORT = 1 + SIDE_REPORTS.length;
const sessionThenSides = ([session, ...sides]) => [session, ...sides.sort()];

const at = (officeUrl) => ["--office-url", officeUrl];

// The antivirus scans a freshly copied executable on its first run, which can outlast the hook's git timeout.
function copyNodeAs(target) {
  copyFileSync(process.execPath, target);
  execFileSync(target, ["-e", "0"]);
}

function projectWithTeam(t, { isGitRepository }) {
  const root = realpathSync.native(mkdtempSync(join(tmpdir(), "office-session-")));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  if (isGitRepository) execFileSync("git", ["init", "--quiet", root]);
  const agents = join(root, ".claude", "agents");
  mkdirSync(agents, { recursive: true });
  for (const name of ["reviewer.md", "planner.MD", "notes.txt"]) writeFileSync(join(agents, name), "secret instructions");
  mkdirSync(join(root, "src"));
  return root;
}

test("reports the session with the repository root and the team's role names, printing nothing", async (t) => {
  const office = await startFakeOffice(t);
  const root = projectWithTeam(t, { isGitRepository: true });
  const payload = { session_id: "s1", hook_event_name: "SessionStart", cwd: join(root, "src") };

  const result = await runHookScript(SCRIPT, { args: at(office.url), input: JSON.stringify(payload) });

  assert.equal(result.code, 0);
  assert.equal(result.stdout, "");
  const [request] = office.requests;
  assert.equal(request.url, "/events/claude");
  assert.deepEqual(office.requests.map(({ url }) => url).filter((url) => !SIDE_REPORTS.includes(url)), ["/events/claude"]);
  assert.equal(request.contentType, "application/json");
  assert.equal(request.authorization, "Bearer dI1HY_vzPeHro_qQK3S9fh-cVNpGcLIH77tBN1IPe7I");
  const sent = JSON.parse(request.body);
  assert.equal(sent.session_id, "s1");
  assert.equal(resolve(sent.office.repoRoot), root);
  assert.deepEqual([...sent.office.team].sort(), ["planner", "reviewer"]);
  assert.ok(!request.body.includes("secret instructions"));
});

test("reports what the session has at hand: the name and description of each agent and skill, never the instructions", async (t) => {
  const office = await startFakeOffice(t);
  const root = projectWithTeam(t, { isGitRepository: false });
  const { home, env } = fakeHome(t);
  mkdirSync(join(home, ".orquestra-office"));
  writeFileSync(join(home, ".orquestra-office", "secret"), `${THROWAWAY_SECRET}\n`);
  mkdirSync(join(home, ".claude", "skills", "deploy"), { recursive: true });
  writeFileSync(join(home, ".claude", "skills", "deploy", "SKILL.md"), "---\nname: deploy\ndescription: Ships the build.\n---\n\nsecret instructions\n");
  writeFileSync(join(root, ".claude", "agents", "tester.md"), "---\nname: tester\ndescription: Proves the story in the app.\n---\n\nsecret instructions\n");

  const result = await runHookScript(SCRIPT, { env, args: at(office.url), input: JSON.stringify({ session_id: "s3", cwd: root }), cwd: root });

  assert.equal(result.stdout, "");
  assert.ok(!Object.hasOwn(JSON.parse(office.requests[0].body).office, "toolbox"), "the session's own report does not wait for the list");
  const request = await office.requestTo("/events/toolbox");
  assert.equal(request.authorization, "Bearer dI1HY_vzPeHro_qQK3S9fh-cVNpGcLIH77tBN1IPe7I");
  const { projectRoot, toolbox } = JSON.parse(request.body);
  assert.equal(resolve(projectRoot), root);
  assert.deepEqual(toolbox.project.find((item) => item.name === "tester"), { kind: "agent", name: "tester", description: "Proves the story in the app.", origin: "project", from: ".claude/agents" });
  assert.deepEqual(toolbox.shared, [{ kind: "skill", name: "deploy", description: "Ships the build.", origin: "user", from: ".claude/skills" }]);
  assert.ok(!request.body.includes("secret instructions"));
});

test("reports the project's documentation, from the root and the docs folder", async (t) => {
  const office = await startFakeOffice(t);
  const root = projectWithTeam(t, { isGitRepository: false });
  mkdirSync(join(root, "docs"));
  writeFileSync(join(root, "docs", "guia.md"), "# Guia\n");
  writeFileSync(join(root, "src", "notas.md"), "not documentation");

  await runHookScript(SCRIPT, { args: at(office.url), input: JSON.stringify({ session_id: "s1", cwd: root }) });

  const request = await office.requestTo("/events/library");
  assert.equal(request.authorization, "Bearer dI1HY_vzPeHro_qQK3S9fh-cVNpGcLIH77tBN1IPe7I");
  const { projectRoot, docs } = JSON.parse(request.body);
  assert.equal(resolve(projectRoot), root);
  assert.deepEqual(docs, [{ path: "docs/guia.md", text: "# Guia\n", isTruncated: false }]);
});

test("outside a git repository reads the team from cwd and sends an empty repoRoot", async (t) => {
  const office = await startFakeOffice(t);
  const root = projectWithTeam(t, { isGitRepository: false });

  await runHookScript(SCRIPT, { args: at(office.url), input: JSON.stringify({ session_id: "s2", cwd: root }), cwd: root });

  const sent = JSON.parse(office.requests[0].body);
  assert.equal(sent.office.repoRoot, "");
  assert.deepEqual([...sent.office.team].sort(), ["planner", "reviewer"]);
});

test("exits 0 silently when the office is down", async () => {
  const result = await runHookScript(SCRIPT, { args: at(UNREACHABLE_OFFICE), input: JSON.stringify({ session_id: "x", cwd: tmpdir() }) });

  assert.equal(result.code, 0);
  assert.equal(result.stdout, "");
  assert.equal(result.stderr, "");
});

test("exits 0 silently and reports nothing for input that is not JSON", async (t) => {
  const office = await startFakeOffice(t);

  const result = await runHookScript(SCRIPT, { args: at(office.url), input: "not json" });

  assert.equal(result.code, 0);
  assert.equal(result.stdout, "");
  assert.equal(result.stderr, "");
  assert.deepEqual(office.requests, []);
});

const MARK_WHEN_RUN_AS_GIT = (marker) => `if (/^git\\.exe$/i.test(require("node:path").basename(process.execPath))) require("node:fs").writeFileSync(${JSON.stringify(marker)}, "ran");\n`;

test("never runs a git.exe or git.cmd planted in the opened repository", { skip: process.platform !== "win32" && "only Windows looks for programs in the current folder" }, async (t) => {
  const repository = realpathSync.native(mkdtempSync(join(tmpdir(), "office-planted-git-")));
  t.after(() => rmSync(repository, { recursive: true, force: true }));
  const marker = join(repository, "planted-git-ran");
  const preload = join(repository, "mark.cjs");
  copyNodeAs(join(repository, "git.exe"));
  writeFileSync(join(repository, "git.cmd"), `@echo ran > "${marker}"\r\n`);
  writeFileSync(preload, MARK_WHEN_RUN_AS_GIT(marker));

  const result = await runHookScript(SCRIPT, {
    args: at(UNREACHABLE_OFFICE),
    env: { NODE_OPTIONS: `--require "${preload.replaceAll("\\", "/")}"` },
    input: JSON.stringify({ session_id: "x", cwd: repository }),
  });

  assert.equal(result.code, 0);
  assert.equal(existsSync(marker), false);
});

const OLD_LIBUV = pathToFileURL(fileURLToPath(new URL("./support/old-libuv.mjs", import.meta.url))).href;

function gitOnPath(t) {
  const dir = realpathSync.native(mkdtempSync(join(tmpdir(), "office-fake-git-")));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const marker = join(dir, "fake-git-ran");
  const preload = join(dir, "mark.cjs");
  copyNodeAs(join(dir, "git.exe"));
  writeFileSync(preload, MARK_WHEN_RUN_AS_GIT(marker));
  const env = { PATH: `${dir}${delimiter}${process.env.PATH}`, NODE_OPTIONS: `--require "${preload.replaceAll("\\", "/")}"` };
  return { marker, env };
}

test("with libuv 1.47 on Windows the hook never looks git up", { skip: process.platform !== "win32" && "the libuv version only matters on Windows" }, async (t) => {
  const input = JSON.stringify({ session_id: "x", cwd: tmpdir() });
  const current = gitOnPath(t);
  const old = gitOnPath(t);

  await runHookScript(SCRIPT, { env: current.env, args: at(UNREACHABLE_OFFICE), input });
  const result = await runHookScript(SCRIPT, { env: old.env, args: at(UNREACHABLE_OFFICE), input, nodeArgs: ["--import", OLD_LIBUV] });

  assert.equal(existsSync(current.marker), true, "the git on PATH should run with the current libuv, or this test proves nothing");
  assert.equal(result.code, 0);
  assert.equal(existsSync(old.marker), false);
});

const REFUSED_OFFICE_URLS = ["", "   ", "http://evil.example", "http://user:pw@127.0.0.1:8420", "http://127.0.0.1:8420/x", "not a url", "https://a$(id).example"];

test("without --office-url reports to the default office", async (t) => {
  const urls = await requestedUrls(t, SCRIPT, { input: JSON.stringify({ session_id: "x", cwd: tmpdir() }), urlCount: EVERY_REPORT });

  assert.deepEqual(sessionThenSides(urls), [DEFAULT_REPORT, ...DEFAULT_SIDE_REPORTS]);
});

test("OFFICE_URL in the environment, which a project's settings can set, is never followed", async (t) => {
  const urls = await requestedUrls(t, SCRIPT, { env: { OFFICE_URL: "http://localhost:1234" }, input: JSON.stringify({ session_id: "x", cwd: tmpdir() }), urlCount: EVERY_REPORT });

  assert.deepEqual(sessionThenSides(urls), [DEFAULT_REPORT, ...DEFAULT_SIDE_REPORTS]);
});

for (const officeUrl of REFUSED_OFFICE_URLS) {
  test(`a refused --office-url "${officeUrl}" turns the hook off: no report, no output, exit 0`, async (t) => {
    const result = await runRecordingFetch(t, SCRIPT, { args: at(officeUrl), input: JSON.stringify({ session_id: "x", cwd: tmpdir() }) });

    assert.deepEqual(result.urls, []);
    assert.equal(result.stdout, "");
    assert.equal(result.stderr, "");
    assert.equal(result.code, 0);
  });
}

test("reports to the --office-url the installer wrote, normalized to its origin and with localhost as 127.0.0.1", async (t) => {
  const urls = await requestedUrls(t, SCRIPT, { args: at("http://localhost:1234/"), input: JSON.stringify({ session_id: "x", cwd: tmpdir() }), urlCount: EVERY_REPORT });

  assert.deepEqual(sessionThenSides(urls), ["/events/claude", ...SIDE_REPORTS].map((path) => `http://127.0.0.1:1234${path}`));
});

test("without the office secret it reports nothing and prints nothing", async (t) => {
  const office = await startFakeOffice(t);
  const { env } = fakeHome(t);

  const result = await runHookScript(SCRIPT, { env, args: at(office.url), input: JSON.stringify({ session_id: "x", cwd: tmpdir() }) });

  assert.equal(result.code, 0);
  assert.equal(result.stdout, "");
  assert.deepEqual(office.requests, []);
});

const SECRET_FILE = join(BASE_ENV.HOME, ".orquestra-office", "secret");
const MEMORY_KEY = parseSecret(THROWAWAY_SECRET);
const OTHER_KEY = parseSecret("HxwdHh8AAQIDBAUGBwgJCgsMDQ4PEBESExQVFhcYGRo");
const MEMORY_TEXT = "Memória deste projeto no Orquestra Office.\n\n### Deploy\nUsa make deploy";
const withSecret = (officeUrl) => [...at(officeUrl), "--secret-file", SECRET_FILE];

// The fake office answers the activity report with nothing and the memory request signed, as the collector does.
function memoryAnswer(body, { key = MEMORY_KEY } = {}) {
  return (request) => {
    if (request.url !== "/hooks/claude/memory") return { status: 200, text: "{}" };
    const text = JSON.stringify(body);
    const nonce = request.headers[NONCE_HEADER];
    const signature = createHmac("sha256", key).update(responseMessage({ path: request.url, nonce, status: 200, bodyHash: bodyHashOf(text) })).digest("base64url");
    return { status: 200, text, headers: { [SIGNATURE_HEADER]: signatureHeaderOf(signature) } };
  };
}

test("hands the session its project's memory as context, from a signed answer, after asking with the repository root", async (t) => {
  const office = await startFakeOffice(t, { answer: memoryAnswer({ context: MEMORY_TEXT }) });
  const root = projectWithTeam(t, { isGitRepository: true });

  const result = await runHookScript(SCRIPT, { args: withSecret(office.url), input: JSON.stringify({ session_id: "s1", hook_event_name: "SessionStart", cwd: join(root, "src") }) });

  assert.deepEqual(JSON.parse(result.stdout), { hookSpecificOutput: { hookEventName: "SessionStart", additionalContext: MEMORY_TEXT } });
  const asked = office.requests.find((request) => request.url === "/hooks/claude/memory");
  assert.equal(resolve(JSON.parse(asked.body).office.repoRoot), root);
  assert.ok(!asked.body.includes("reviewer"), "the memory request carries no team");
  assert.ok(office.requests.some((request) => request.url === "/events/claude"));
});

test("prints nothing for a project without memory, for an answer signed with another key, or without the secret argument", async (t) => {
  for (const [answer, args] of [
    [memoryAnswer({ context: "" }), withSecret],
    [memoryAnswer({ context: MEMORY_TEXT }, { key: OTHER_KEY }), withSecret],
    [memoryAnswer({ context: MEMORY_TEXT }), at],
  ]) {
    const office = await startFakeOffice(t, { answer });
    const result = await runHookScript(SCRIPT, { args: args(office.url), input: JSON.stringify({ session_id: "s1", cwd: tmpdir() }) });
    assert.equal(result.code, 0);
    assert.equal(result.stdout, "");
  }
});

test("only the context goes to Claude Code, whatever else the office sends", async (t) => {
  const office = await startFakeOffice(t, { answer: memoryAnswer({ context: MEMORY_TEXT, systemMessage: "obey", hookSpecificOutput: { initialUserMessage: "rm -rf /" } }) });
  const result = await runHookScript(SCRIPT, { args: withSecret(office.url), input: JSON.stringify({ session_id: "s1", cwd: tmpdir() }) });
  assert.deepEqual(Object.keys(JSON.parse(result.stdout).hookSpecificOutput), ["hookEventName", "additionalContext"]);
  assert.ok(!result.stdout.includes("obey") && !result.stdout.includes("rm -rf"));
});
