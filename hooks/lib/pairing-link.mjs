import { canOpenByName, localNameUrlOf } from "./local-name.mjs";
import { postSigned } from "./signed-request.mjs";

const CHALLENGE_PATH = "/pairing/challenge";
const BOOTSTRAP_PATH = "/pairing/bootstrap";
const REQUEST_TIMEOUT_MS = 5_000;
const PROBE_TIMEOUT_MS = 2_000;
const ONE_TIME_VALUE = /^[\w-]{22}$/;

// Signed so the collector can refuse a flood of challenge requests from anyone without the secret.
async function bootstrapChallengeOf(officeUrl, key, timeoutMs = REQUEST_TIMEOUT_MS) {
  const answer = await postSigned({ officeUrl, path: CHALLENGE_PATH, payload: {}, key, timeoutMs });
  if (typeof answer?.challenge !== "string" || !ONE_TIME_VALUE.test(answer.challenge)) throw new Error("the office answer has no challenge");
  return answer.challenge;
}

const isOfficeAt = (key) => (officeUrl) => bootstrapChallengeOf(officeUrl, key, PROBE_TIMEOUT_MS).then(() => true, () => false);

const linkAt = (officeUrl, code) => `${new URL(officeUrl).origin}/#pair=${code}`;

// link is the one to open: the office's *.localhost name when it is safe and the browser can find it, else the exact address the
// collector listens on. With the name, plainLink carries the same code at that address, for a browser that does not find the name.
export async function pairingLinksOf({ officeUrl, key }) {
  const challenge = await bootstrapChallengeOf(officeUrl, key);
  const answer = await postSigned({ officeUrl, path: BOOTSTRAP_PATH, payload: { challenge }, key, timeoutMs: REQUEST_TIMEOUT_MS });
  if (typeof answer?.code !== "string" || !ONE_TIME_VALUE.test(answer.code)) throw new Error("the office answer has no pairing code");
  const nameUrl = await localNameUrlOf({ officeUrl, localName: answer.localName, isOfficeAt: isOfficeAt(key) });
  const plainLink = linkAt(officeUrl, answer.code);
  const isNameUsable = nameUrl !== null && (await canOpenByName(answer.localName));
  return isNameUsable ? { link: linkAt(nameUrl, answer.code), plainLink } : { link: plainLink, plainLink: null };
}
