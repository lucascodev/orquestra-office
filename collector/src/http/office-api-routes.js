import { ATTACHMENT_OUTCOME } from "../attachments/application/save-attachment.js";
import { OUTCOME } from "../control/application/outcome.js";
import { isNonce } from "../shared/auth/signed-message.js";
import { readJsonBody, sendImage, sendJson } from "./json-io.js";
import { decodePathSegment } from "./url-path.js";

const API_BODY_LIMIT = 64 * 1024;
const STATUS_OF_OUTCOME = { [OUTCOME.DONE]: 200, [OUTCOME.NOT_FOUND]: 404, [OUTCOME.INVALID]: 400 };
const TEMPLATE_ROUTE = /^\/api\/projects\/(.+)\/template$/;
const CLOSE_ROUTE = /^\/api\/projects\/(.+)\/close$/;
const DECISION_ROUTE = /^\/api\/decisions\/([\w-]+)$/;
const MESSAGE_ROUTE = "/api/agents/message";
const ATTACHMENT_ROUTE = "/api/attachments";
// An 8 MB file grows by a third in base64, plus the JSON around it.
const ATTACHMENT_BODY_LIMIT = 11 * 1024 * 1024;
const STATUS_OF_ATTACHMENT = {
  [ATTACHMENT_OUTCOME.SAVED]: 200, [ATTACHMENT_OUTCOME.UNSUPPORTED]: 415, [ATTACHMENT_OUTCOME.TOO_LARGE]: 413,
  [ATTACHMENT_OUTCOME.INVALID]: 400, [ATTACHMENT_OUTCOME.UNAVAILABLE]: 503,
};
const RUNNER_TICKET_ROUTE = "/api/runner-ticket";
const NO_PLAN = Object.freeze({ plan: null });
const ATTACHMENT_FILE_ROUTE = /^\/api\/attachments\/([\w.-]+)$/;

function sinceOf(url) {
  const since = Number(url.searchParams.get("since"));
  return Number.isFinite(since) ? since : 0;
}

const NO_MEMORY = Object.freeze({ handlesGet: () => false, handlesPost: () => false });
const NO_TOOLBOX = Object.freeze({ handlesGet: () => false });
const NO_LIBRARY = Object.freeze({ handlesGet: () => false });
const NO_CHANGES = Object.freeze({ handlesGet: () => false });

export function createOfficeApiRoutes({ store, history, images, stream, officeView, decidePendingRequest, sendMessageToAgent, saveAttachment, readAttachmentImage, panelAuth, signRunnerTicket, memory = NO_MEMORY, toolbox = NO_TOOLBOX, library = NO_LIBRARY, changes = NO_CHANGES, historyOf = (agentKey) => history.of(agentKey) }) {
  // The runner on this machine trusts a page that brings its nonce signed with the office key; only a paired page gets one.
  function runnerTicket(res, nonce) {
    if (!isNonce(nonce)) return sendJson(res, 400, { error: "invalid nonce" });
    const ticket = signRunnerTicket(nonce);
    return ticket ? sendJson(res, 200, { ticket }) : sendJson(res, 503, { error: "office secret missing" });
  }

  function attachment(res, body) {
    const { outcome, attachment: saved } = saveAttachment({ name: body?.name, data: body?.data });
    return sendJson(res, STATUS_OF_ATTACHMENT[outcome], saved ?? { error: outcome });
  }

  async function post(req, res, url) {
    if (memory.handlesPost(url.pathname)) return memory.post(req, res, url);
    const isAttachment = url.pathname === ATTACHMENT_ROUTE;
    const body = await readJsonBody(req, isAttachment ? ATTACHMENT_BODY_LIMIT : API_BODY_LIMIT);
    if (isAttachment) return attachment(res, body);

    const templateRoute = url.pathname.match(TEMPLATE_ROUTE);
    if (templateRoute) {
      const projectKey = decodePathSegment(templateRoute[1]);
      return sendJson(res, projectKey !== null && store.setTemplate(projectKey, body?.template) ? 200 : 400, {});
    }
    const closeRoute = url.pathname.match(CLOSE_ROUTE);
    if (closeRoute) {
      const projectKey = decodePathSegment(closeRoute[1]);
      return sendJson(res, projectKey !== null && store.closeProject(projectKey) ? 200 : 404, {});
    }
    const decisionRoute = url.pathname.match(DECISION_ROUTE);
    if (decisionRoute) return sendJson(res, STATUS_OF_OUTCOME[decidePendingRequest(decisionRoute[1], body)], {});
    if (url.pathname === RUNNER_TICKET_ROUTE) return runnerTicket(res, body?.nonce);
    if (url.pathname === MESSAGE_ROUTE) return sendJson(res, STATUS_OF_OUTCOME[sendMessageToAgent({ agentKey: body?.key, text: body?.text })], {});
    return sendJson(res, 404, {});
  }

  // Loading the state is what the page does on every visit, so the cookie is renewed there for another 90 days.
  const getRoutes = {
    "/api/state": (req, res, url, session) => sendJson(res, 200, officeView(), { "Set-Cookie": panelAuth.sessionCookie(session.token) }),
    "/api/stream": (req, res, url, session) => stream.subscribe(req, res, session.device.id),
    "/api/agents/history": (req, res, url) => sendJson(res, 200, { entries: historyOf(url.searchParams.get("key") ?? "") }),
    "/api/agents/plan": (req, res, url) => sendJson(res, 200, store.planOf(url.searchParams.get("key") ?? "") ?? NO_PLAN),
    "/api/journal": (req, res, url) => sendJson(res, 200, { entries: store.journalSince(sinceOf(url)) }),
    "/api/history-images": (req, res, url) => {
      const image = images.get(url.searchParams.get("id") ?? "");
      return image ? sendImage(res, image.mediaType, Buffer.from(image.data, "base64")) : sendJson(res, 404, {});
    },
  };

  function attachmentImage(res, fileName) {
    const image = readAttachmentImage(fileName);
    return image ? sendImage(res, image.mediaType, image.bytes) : sendJson(res, 404, {});
  }

  function get(req, res, url, session) {
    if (memory.handlesGet(url.pathname)) return memory.get(res, url);
    if (toolbox.handlesGet(url.pathname)) return toolbox.get(res);
    if (library.handlesGet(url.pathname)) return library.get(res, url);
    if (changes.handlesGet(url.pathname)) return changes.get(res, url);
    const attachmentFile = url.pathname.match(ATTACHMENT_FILE_ROUTE);
    if (attachmentFile) return attachmentImage(res, attachmentFile[1]);
    if (!Object.hasOwn(getRoutes, url.pathname)) return sendJson(res, 404, {});
    return getRoutes[url.pathname](req, res, url, session);
  }

  // Every /api route needs a paired device; without one the answer is 401, whatever the path.
  async function handle(req, res, url) {
    if (req.method !== "GET" && req.method !== "POST") return sendJson(res, 405, {});
    const session = panelAuth.admit(req, res);
    if (!session) return undefined;
    return req.method === "GET" ? get(req, res, url, session) : post(req, res, url);
  }

  return { handle };
}
