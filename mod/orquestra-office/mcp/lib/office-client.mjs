import { readFile } from "node:fs/promises";
import { join } from "node:path";

// The collector listens on this machine only; the office's hooks and the mod reach it at the same address.
export const OFFICE_URL = "http://127.0.0.1:8420";
// Written by the office installer, readable only by you: the same token the activity hooks and the mod send.
const ACTIVITY_HEADER_FILE = join(".orquestra-office", "activity.header");
const AUTHORIZATION_LINE = /^Authorization:\s*(Bearer\s+\S+)\s*$/m;
const REQUEST_TIMEOUT_MS = 3_000;

export class OfficeUnavailableError extends Error {}

export async function authorizationIn(home) {
  if (!home) return null;
  const header = await readFile(join(home, ACTIVITY_HEADER_FILE), "utf8").catch(() => "");
  return AUTHORIZATION_LINE.exec(header)?.[1] ?? null;
}

/** Posts to the office with the activity token; throws OfficeUnavailableError when the office cannot be reached at all. */
export function createOfficeClient({ home, officeUrl = OFFICE_URL, fetchImpl = fetch }) {
  return async function post(path, payload) {
    const authorization = await authorizationIn(home);
    if (!authorization) throw new OfficeUnavailableError("missing token");
    let response;
    try {
      response = await fetchImpl(`${officeUrl}${path}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: authorization },
        body: JSON.stringify(payload),
        redirect: "error",
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
    } catch (error) {
      throw new OfficeUnavailableError(error.message);
    }
    const body = await response.json().catch(() => ({}));
    return { status: response.status, body };
  };
}
