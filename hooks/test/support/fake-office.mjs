import { createServer } from "node:http";
import { isIPv6 } from "node:net";

const IPV4_LOOPBACK = "127.0.0.1";
const ANY_FREE_PORT = 0;
const EMPTY_ANSWER = () => ({ status: 200, text: "", headers: {} });

// answer receives each request (url, headers, body) and returns the status, text and headers to send back.
export async function startFakeOffice(t, { answer = EMPTY_ANSWER, host = IPV4_LOOPBACK, port = ANY_FREE_PORT } = {}) {
  const requests = [];
  const server = createServer((request, response) => {
    const chunks = [];
    request.on("data", (chunk) => chunks.push(chunk));
    request.on("end", () => {
      const recorded = {
        method: request.method,
        url: request.url,
        contentType: request.headers["content-type"],
        authorization: request.headers.authorization ?? null,
        body: Buffer.concat(chunks).toString("utf8"),
      };
      requests.push(recorded);
      const { status = 200, text = "", headers = {} } = answer({ ...recorded, headers: request.headers });
      response.writeHead(status, headers);
      response.end(text);
    });
  });
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, host, resolve);
  });
  t.after(() => new Promise((resolve) => { server.closeAllConnections(); server.close(resolve); }));
  return { url: `http://${isIPv6(host) ? `[${host}]` : host}:${server.address().port}`, requests, requestTo: (url) => requestTo(requests, url) };
}

const POLL_MS = 50;
const WAIT_LIMIT_MS = 15_000;

// A report sent by a process the hook left running arrives after the hook is gone.
async function requestTo(requests, url) {
  const deadline = Date.now() + WAIT_LIMIT_MS;
  while (Date.now() < deadline) {
    const found = requests.find((request) => request.url === url);
    if (found) return found;
    await new Promise((resolve) => setTimeout(resolve, POLL_MS));
  }
  throw new Error(`the office got no request to ${url}`);
}
