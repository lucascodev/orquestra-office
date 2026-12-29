import { claudeActorOf, normalizeClaudeEvent } from "../claude/claude-event.js";
import { claudeFileChangeOf } from "../claude/claude-file-change.js";
import { claudeSessionIdOf } from "../claude/claude-session-id.js";
import { claudeHistoryEntry } from "../claude/claude-history-entry.js";
import { decidedElsewhereSignalOf } from "../claude/decided-elsewhere-signal.js";
import { rememberRulesOf } from "../claude/remember-rules.js";
import { questionsOf } from "../claude/hook-questions.js";
import { answersOf, permissionDecisionOf, queuedMessagesOf } from "../claude/hook-responses.js";
import { normalizeStatusline } from "../claude/statusline-reading.js";
import { normalizeCodexEvent } from "../codex/codex-event.js";
import { HOOK_ACCESS } from "./hook-auth.js";
import { parseJsonOrNull, readRawBody, sendJson, sendJsonText } from "./json-io.js";
import { isJson } from "./request-policy.js";

const EVENT_BODY_LIMIT = 8 * 1024 * 1024;
const OK_STATUS = 200;
const LEGACY_ANSWER = Object.freeze({});
const NO_NARRATION = () => null;
const INBOX_ROUTE = "/mod/inbox";
const NOTHING_TO_RELEASE = () => 0;
const NO_CHANGES = () => undefined;

export function createHookRoutes({ store, activity, holdPermission, holdQuestion, deliverQueuedMessages, takeInbox = () => null, releaseDecidedElsewhere = NOTHING_TO_RELEASE, hookAuth, legacyHooks, narrationOf = NO_NARRATION, recordChange = NO_CHANGES, moreActivity = {}, moreSigned = {}, modRoutes = {} }) {
  const actorOf = (payload) => (payload?.session_id ? claudeActorOf(payload) : null);
  // Every hook also tells whether a request still held in the office was already decided in the terminal.
  function record(payload) {
    activity.record(normalizeClaudeEvent(payload), claudeHistoryEntry(payload), payload?.session_id ? narrationOf(payload) : null);
    if (payload?.session_id) recordChange(claudeFileChangeOf(payload, { root: store.projectKeyOfSession(claudeSessionIdOf(payload)) }));
    releaseDecidedElsewhere(decidedElsewhereSignalOf(payload));
  }

  async function permission(payload, onAbort) {
    record(payload);
    return permissionDecisionOf(await holdPermission({ actor: actorOf(payload), toolName: payload?.tool_name, toolInput: payload?.tool_input, rememberRules: rememberRulesOf(payload?.permission_suggestions), onAbort }));
  }

  async function question(payload, onAbort) {
    return answersOf(await holdQuestion({ actor: actorOf(payload), questions: questionsOf(payload?.tool_input), toolInput: payload?.tool_input, onAbort }));
  }

  function stop(payload) {
    record(payload);
    return queuedMessagesOf(deliverQueuedMessages(actorOf(payload)));
  }

  const activityRoutes = {
    "/events/claude": record,
    "/events/codex": (payload) => store.apply(normalizeCodexEvent(payload)),
    "/events/statusline": (payload) => store.recordUsage(normalizeStatusline(payload)),
    ...moreActivity,
  };

  const signedRoutes = {
    "/hooks/claude/permission": permission,
    "/hooks/claude/question": question,
    "/hooks/claude/stop": stop,
    ...moreSigned,
  };

  // Hooks from before the signatures get the empty answer Claude Code reads as "no decision", so nothing breaks in the terminal.
  function answerLegacy(res) {
    legacyHooks.see();
    return sendJson(res, OK_STATUS, LEGACY_ANSWER);
  }

  function handleActivity(req, res, path, body) {
    const access = hookAuth.activityAccessOf(req);
    if (access === HOOK_ACCESS.REFUSED) return sendJson(res, 401, { error: "invalid token" });
    if (access === HOOK_ACCESS.LEGACY) return answerLegacy(res);
    activityRoutes[path](parseJsonOrNull(body));
    return sendJson(res, OK_STATUS, {});
  }

  async function handleSigned(req, res, path, body) {
    const { access, nonce } = hookAuth.signedAccessOf(req, path, body);
    if (access === HOOK_ACCESS.REFUSED) return sendJson(res, 401, { error: "invalid signature" });
    if (access === HOOK_ACCESS.LEGACY) return answerLegacy(res);
    const onAbort = (abort) => res.on("close", () => { if (!res.writableFinished) abort(); });
    const text = JSON.stringify(await signedRoutes[path](parseJsonOrNull(body), onAbort));
    const signature = hookAuth.responseSignatureOf({ path, nonce, status: OK_STATUS, body: text });
    if (!signature) return sendJson(res, 401, { error: "office secret missing" });
    return sendJsonText(res, OK_STATUS, text, signature);
  }

  async function handle(req, res, url) {
    if (!isJson(req)) return sendJson(res, 415, {});
    const body = await readRawBody(req, EVENT_BODY_LIMIT);
    if (url.pathname === INBOX_ROUTE) return handleInbox(req, res, body);
    if (Object.hasOwn(modRoutes, url.pathname)) return handleMod(req, res, url.pathname, body);
    if (Object.hasOwn(activityRoutes, url.pathname)) return handleActivity(req, res, url.pathname, body);
    return handleSigned(req, res, url.pathname, body);
  }

  // The mod sends the same activity token as the hooks and gets back the messages waiting for its session.
  function handleInbox(req, res, body) {
    if (hookAuth.activityAccessOf(req) !== HOOK_ACCESS.GRANTED) return sendJson(res, 401, { error: "invalid token" });
    const messages = takeInbox(parseJsonOrNull(body)?.session_id);
    return messages === null ? sendJson(res, 400, { error: "invalid session" }) : sendJson(res, OK_STATUS, { messages });
  }

  // The office's plugin answers with the same token as the inbox; each route says its own status and body.
  function handleMod(req, res, path, body) {
    if (hookAuth.activityAccessOf(req) !== HOOK_ACCESS.GRANTED) return sendJson(res, 401, { error: "invalid token" });
    const { status, body: answer } = modRoutes[path](parseJsonOrNull(body));
    return sendJson(res, status, answer);
  }

  const handles = (pathname) => pathname === INBOX_ROUTE || [activityRoutes, signedRoutes, modRoutes].some((routes) => Object.hasOwn(routes, pathname));

  return { handles, handle };
}
