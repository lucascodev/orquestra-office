const POLL_MS = 250;

const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export async function isTrueWithin(check, limitMs, { pollMs = POLL_MS } = {}) {
  const deadline = Date.now() + limitMs;
  while (Date.now() < deadline) {
    if (await check()) return true;
    await pause(pollMs);
  }
  return false;
}
