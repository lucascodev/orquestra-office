import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { test } from "node:test";
import { canOpenByName, localNameUrlOf } from "../lib/local-name.mjs";
import { browserCommandFor, isSafeLink, openBrowser } from "../lib/open-browser.mjs";
import { parseSecret } from "../lib/office-secret.mjs";
import { NONCE_HEADER, SIGNATURE_HEADER, bodyHashOf, requestMessage, responseMessage, signatureFromHeader, signatureHeaderOf } from "../lib/signed-message.mjs";
import { fakeHome } from "./support/fake-home.mjs";
import { startFakeOffice } from "./support/fake-office.mjs";
import { runHookScript, THROWAWAY_SECRET } from "./support/run-hook-script.mjs";

const SCRIPT = "open-office.mjs";
const KEY = parseSecret(THROWAWAY_SECRET);
const OTHER_KEY = parseSecret("HxwdHh8AAQIDBAUGBwgJCgsMDQ4PEBESExQVFhcYGRo");
const CODE = "AAECAwQFBgcICQoLDA0ODw";
const CHALLENGE = "DwAODQwLCgkIBwYFBAMCAQ";
const CHALLENGE_PATH = "/pairing/challenge";
const UNREACHABLE_OFFICE = "http://127.0.0.1:1";
const LOCAL_NAME = "orquestra.localhost";
const IPV6_LOOPBACK = "::1";
const NO_IPV6 = new Set(["EADDRNOTAVAIL", "EAFNOSUPPORT"]);

const hmacOf = (key, message) => createHmac("sha256", key).update(message).digest("base64url");

const isRequestSigned = (request) =>
  signatureFromHeader(request.headers[SIGNATURE_HEADER]) === hmacOf(KEY, requestMessage({ path: request.url, nonce: request.headers[NONCE_HEADER], bodyHash: bodyHashOf(request.body) }));

function signedAnswer(request, body, key = KEY) {
  const text = JSON.stringify(body);
  const signature = hmacOf(key, responseMessage({ path: request.url, nonce: request.headers[NONCE_HEADER], status: 200, bodyHash: bodyHashOf(text) }));
  return { status: 200, text, headers: { [SIGNATURE_HEADER]: signatureHeaderOf(signature) } };
}

// Like the collector: the challenge, too, is given only for a signed request, and comes back signed.
function bootstrapAnswer(body, { key = KEY, isSigned = true, challengeStatus = 200 } = {}) {
  return (request) => {
    if (!isRequestSigned(request)) return { status: 401, text: "{}" };
    if (request.url === CHALLENGE_PATH) return challengeStatus === 200 ? signedAnswer(request, { challenge: CHALLENGE, expiresAt: 1 }) : { status: challengeStatus, text: "{}" };
    if (JSON.parse(request.body).challenge !== CHALLENGE) return { status: 401, text: "{}" };
    const answer = signedAnswer(request, body, key);
    return isSigned ? answer : { ...answer, headers: {} };
  };
}

const openOffice = (officeUrl, env = {}) => runHookScript(SCRIPT, { env: { OFFICE_URL: officeUrl, ...env }, args: ["--no-open"] });

test("asks the office for a code with a signed request and prints the link at the address the collector listens on", async (t) => {
  const office = await startFakeOffice(t, { answer: bootstrapAnswer({ code: CODE, expiresAt: 1, urls: [] }) });

  const result = await openOffice(office.url);

  assert.equal(result.code, 0);
  assert.deepEqual(office.requests.map((request) => request.url), [CHALLENGE_PATH, "/pairing/bootstrap"]);
  assert.deepEqual(JSON.parse(office.requests[1].body), { challenge: CHALLENGE });
  assert.match(result.stdout, new RegExp(`^http://127\\.0\\.0\\.1:${new URL(office.url).port}/#pair=${CODE}$`, "m"));
});

test("a localhost office address gives a link to 127.0.0.1, never one the browser could send to ::1", async (t) => {
  const office = await startFakeOffice(t, { answer: bootstrapAnswer({ code: CODE, expiresAt: 1, urls: [] }) });
  const port = new URL(office.url).port;

  const result = await openOffice(`http://localhost:${port}`);

  assert.equal(result.code, 0);
  assert.match(result.stdout, new RegExp(`^http://127\\.0\\.0\\.1:${port}/#pair=${CODE}$`, "m"));
  assert.doesNotMatch(result.stdout, /localhost/);
});

// The office the way compose publishes it: one port, on 127.0.0.1 and on ::1. Without IPv6 on this machine there is nothing to test.
async function startOfficeOnBothLoopbacks(t, { ipv6Answer }) {
  const office = await startFakeOffice(t, { answer: bootstrapAnswer({ code: CODE, expiresAt: 1, urls: [], localName: LOCAL_NAME }) });
  const port = Number(new URL(office.url).port);
  try {
    await startFakeOffice(t, { answer: ipv6Answer, host: IPV6_LOOPBACK, port });
  } catch (error) {
    if (!NO_IPV6.has(error.code)) throw error;
    t.skip("this machine has no IPv6 loopback");
    return null;
  }
  return { url: office.url, port };
}

const openedLinkIn = (stdout) => /^http\S+$/m.exec(stdout)?.[0];

test("an office that answers on both loopbacks is opened by its name, with the plain address as the way out", { skip: process.platform === "darwin" }, async (t) => {
  const office = await startOfficeOnBothLoopbacks(t, { ipv6Answer: bootstrapAnswer({ code: CODE }) });
  if (!office) return;

  const result = await openOffice(office.url);

  assert.equal(result.code, 0);
  assert.equal(openedLinkIn(result.stdout), `http://${LOCAL_NAME}:${office.port}/#pair=${CODE}`);
  assert.ok(result.stdout.includes(`\n${office.url}/#pair=${CODE}`));
});

test("a stranger answering on ::1 never gets the name, so it never gets the code nor the cookie", async (t) => {
  const office = await startOfficeOnBothLoopbacks(t, { ipv6Answer: () => ({ status: 200, text: JSON.stringify({ challenge: CHALLENGE }) }) });
  if (!office) return;

  const result = await openOffice(office.url);

  assert.equal(result.code, 0);
  assert.equal(openedLinkIn(result.stdout), `${office.url}/#pair=${CODE}`);
  assert.doesNotMatch(result.stdout, /localhost/);
});

test("with nobody on ::1 the office is opened at 127.0.0.1", async (t) => {
  const office = await startFakeOffice(t, { answer: bootstrapAnswer({ code: CODE, expiresAt: 1, urls: [], localName: LOCAL_NAME }) });

  const result = await openOffice(office.url);

  assert.equal(result.code, 0);
  assert.equal(openedLinkIn(result.stdout), `${office.url}/#pair=${CODE}`);
});

test("only a plain *.localhost name of an office at 127.0.0.1 is ever used", async () => {
  const urlFor = (officeUrl, localName) => localNameUrlOf({ officeUrl, localName, isOfficeAt: async () => true });

  assert.equal(await urlFor("http://127.0.0.1:8420", LOCAL_NAME), `http://${LOCAL_NAME}:8420`);
  for (const name of [null, undefined, "evil.example", "localhost.evil.example", "a.b.localhost", "x@evil.localhost", "localhost"]) {
    assert.equal(await urlFor("http://127.0.0.1:8420", name), null, String(name));
  }
  assert.equal(await urlFor("https://office.example", LOCAL_NAME), null);
  assert.equal(await urlFor("http://[::1]:8420", LOCAL_NAME), null);
});

test("on macOS the name is opened only when the system knows it, since Safari asks the system", async () => {
  const knows = async () => ({ address: "127.0.0.1" });
  const doesNotKnow = async () => { throw new Error("ENOTFOUND"); };

  assert.equal(await canOpenByName(LOCAL_NAME, { platform: "darwin", lookup: knows }), true);
  assert.equal(await canOpenByName(LOCAL_NAME, { platform: "darwin", lookup: doesNotKnow }), false);
  assert.equal(await canOpenByName(LOCAL_NAME, { platform: "win32", lookup: doesNotKnow }), true);
});

test("the challenge request is signed too, so the office can refuse a flood from anyone without the secret", async (t) => {
  const signedPaths = [];
  const answer = bootstrapAnswer({ code: CODE, expiresAt: 1, urls: [] });
  const office = await startFakeOffice(t, { answer: (request) => { if (isRequestSigned(request)) signedPaths.push(request.url); return answer(request); } });

  const result = await openOffice(office.url);

  assert.equal(result.code, 0);
  assert.deepEqual(signedPaths, [CHALLENGE_PATH, "/pairing/bootstrap"]);
});

test("a challenge answer that is not signed with this machine's secret asks for no code", async (t) => {
  const office = await startFakeOffice(t, {
    answer: (request) => (request.url === CHALLENGE_PATH ? { status: 200, text: JSON.stringify({ challenge: CHALLENGE, expiresAt: 1 }) } : bootstrapAnswer({ code: CODE })(request)),
  });

  const result = await openOffice(office.url);

  assert.equal(result.code, 1);
  assert.deepEqual(office.requests.map((request) => request.url), [CHALLENGE_PATH]);
  assert.match(result.stderr, /not signed/);
});

test("without a challenge from the office it asks for no code and opens nothing", async (t) => {
  const office = await startFakeOffice(t, { answer: bootstrapAnswer({ code: CODE }, { challengeStatus: 429 }) });

  const result = await openOffice(office.url);

  assert.equal(result.code, 1);
  assert.deepEqual(office.requests.map((request) => request.url), [CHALLENGE_PATH]);
  assert.doesNotMatch(result.stdout, /#pair=/);
});

test("an answer signed with another key opens nothing", async (t) => {
  const office = await startFakeOffice(t, { answer: bootstrapAnswer({ code: CODE }, { key: OTHER_KEY }) });

  const result = await openOffice(office.url);

  assert.equal(result.code, 1);
  assert.doesNotMatch(result.stdout, /#pair=/);
  assert.match(result.stderr, /not signed/);
});

test("an unsigned answer, as an old collector or a stranger on the port gives, opens nothing", async (t) => {
  const office = await startFakeOffice(t, { answer: bootstrapAnswer({ code: CODE }, { isSigned: false }) });

  const result = await openOffice(office.url);

  assert.equal(result.code, 1);
  assert.doesNotMatch(result.stdout, /#pair=/);
});

test("a signed answer without a well-formed code opens nothing", async (t) => {
  const office = await startFakeOffice(t, { answer: bootstrapAnswer({ code: "x\" & calc" }) });

  const result = await openOffice(office.url);

  assert.equal(result.code, 1);
  assert.doesNotMatch(result.stdout, /#pair=/);
});

test("without the secret it asks nothing and says to run the installer", async (t) => {
  const office = await startFakeOffice(t, { answer: bootstrapAnswer({ code: CODE }) });
  const { env } = fakeHome(t);

  const result = await openOffice(office.url, env);

  assert.equal(result.code, 1);
  assert.match(result.stderr, /install-claude-hooks\.mjs/);
  assert.deepEqual(office.requests, []);
});

test("with the collector down it says so and exits 1", async () => {
  const result = await openOffice(UNREACHABLE_OFFICE);

  assert.equal(result.code, 1);
  assert.match(result.stderr, /collector is running/);
});

test("the browser is opened without a shell reading the link, on each system", () => {
  const link = `http://localhost:8420/#pair=${CODE}`;

  assert.deepEqual(browserCommandFor("win32", link), ["cmd.exe", ["/d", "/c", "start", "", link]]);
  assert.deepEqual(browserCommandFor("darwin", link), ["open", [link]]);
  assert.deepEqual(browserCommandFor("linux", link), ["xdg-open", [link]]);
});

test("only a plain pairing link is ever handed to the system", () => {
  assert.equal(isSafeLink(`http://[::1]:8420/#pair=${CODE}`), true);
  for (const link of ["http://localhost:8420/#pair=a&calc", 'http://localhost/#pair=a"b', "file:///C:/x#pair=a", "http://localhost:8420/x#pair=a", "http://a b/#pair=x"]) {
    assert.equal(isSafeLink(link), false, link);
    assert.throws(() => browserCommandFor("win32", link), /refusing/);
  }
});

test("opening runs the command detached, so the terminal is free at once", () => {
  const calls = [];
  const child = { on: () => child, unref: () => calls.push("unref") };

  openBrowser(`http://localhost:8420/#pair=${CODE}`, { platform: "darwin", run: (command, args, options) => { calls.push([command, args, options.detached]); return child; } });

  assert.deepEqual(calls, [["open", [`http://localhost:8420/#pair=${CODE}`], true], "unref"]);
});
