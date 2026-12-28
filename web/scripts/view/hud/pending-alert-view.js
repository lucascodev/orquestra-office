import { PERMISSION_APPROVAL_TEXT } from "../../data/text/pt-br/permission-approval.js";
import { PLAN_APPROVAL_TEXT } from "../../data/text/pt-br/plan-approval.js";
import { PENDING_ALERT_TEXT } from "../../data/text/pt-br/pending-alert.js";
import { DECISION_ACTION } from "../../domain/office/decision-body.js";
import { countPhrase } from "../../domain/text/count-phrase.js";
import { fillPhrase } from "../../domain/text/fill-phrase.js";
import { toolSummaryText } from "../../domain/terminal/tool-summary-text.js";
import { canApprovePlan, isPlanRequest, planOfRequest } from "../../domain/work-sheet/plan-request.js";
import { esc } from "../shared/escape-html.js";
import { formatCountdown } from "../shared/format.js";
import { renderPlanApproveButtons } from "../shared/plan-approve-buttons.js";
import { renderRememberedRules } from "../shared/remembered-rules.js";
import { renderPlanContent } from "../shared/plan-content.js";
import { shownQuestion } from "../shared/shown-question.js";

const COMMAND_TOOL = "Bash";
const PLAN_REASON_FIELD = "hq-plan-reason";
const DENY_REASON_FIELD = "hq-deny-reason";
const PLAN_WHY_ID = "hq-plan-why";
const REASON_LIMIT = 1000;
const QUESTION = "question";
const TEXT = PENDING_ALERT_TEXT;

const whoOf = (requester) => requester?.name ?? TEXT.unknownAgent;

export function countdownText(remainingMs) {
  if (remainingMs === null) return TEXT.countdown.none;
  if (remainingMs <= 0) return TEXT.countdown.over;
  return fillPhrase(TEXT.countdown.left, { time: formatCountdown(remainingMs) });
}

export function arrivalText(requester, intent) {
  const project = requester?.projectName;
  return fillPhrase(project ? TEXT.arrivalFrom : TEXT.arrival, { who: whoOf(requester), project, intent });
}

export function arrivalsText(arrivals) {
  const [first] = arrivals;
  if (arrivals.length === 1) return arrivalText(first.requester, first.intent);
  return fillPhrase(TEXT.arrivals, { count: arrivals.length, first: arrivalText(first.requester, first.intent) });
}

export const requestsButtonLabel = (count) => countPhrase(TEXT.requestsLabel, count);

export const warningText = (requester) => fillPhrase(TEXT.warning, { who: whoOf(requester) });

function stepButtons({ previousId, nextId, total }) {
  if (total < 2) return "";
  return `<span class="hq-alert-steps">
      <button class="hq-step" type="button" data-step="previous" aria-label="${esc(TEXT.previous)}"${previousId ? "" : " disabled"}>‹</button>
      <button class="hq-step" type="button" data-step="next" aria-label="${esc(TEXT.next)}"${nextId ? "" : " disabled"}>›</button>
    </span>`;
}

export function renderAlertHead({ requester, intent, position, total, previousId, nextId }) {
  return `<span class="hq-alert-mark" aria-hidden="true">!</span>
    <p class="hq-alert-title"><b>${esc(whoOf(requester))}</b>${requester?.projectName ? ` <span class="hq-muted">${esc(fillPhrase(TEXT.inProject, { project: requester.projectName }))}</span>` : ""} ${esc(intent)}</p>
    <span class="hq-alert-meta"><span class="sr-only">${esc(TEXT.request)} </span>${esc(fillPhrase(TEXT.position, { position, total }))}<span aria-hidden="true"> · </span><span data-countdown></span></span>
    ${stepButtons({ previousId, nextId, total })}`;
}

// A session the runner opened has no terminal to send a request back to, so it gets no such button.
const terminalButton = (hasTerminal, label) =>
  (hasTerminal ? `<button class="btn btn-sm btn-ghost" type="button" data-decide="${DECISION_ACTION.TERMINAL}">${label}</button>` : "");

function rememberRow(request) {
  const rules = renderRememberedRules(request.rememberRules);
  if (!rules) return "";
  return `
      <div class="hq-alert-remember">
        <button class="btn btn-sm btn-secondary" type="button" data-decide="${DECISION_ACTION.ALLOW_ALWAYS}">${PERMISSION_APPROVAL_TEXT.allowAlways}</button>${rules}
      </div>`;
}

// The same choices as the terminal: allow once, allow and not ask again for what Claude Code suggested, or deny saying
// what to do instead.
function permissionBody(request, { hasTerminal }) {
  const summary = toolSummaryText(request, { withServer: true });
  const command = request.detail
    ? `<code class="hq-command">${request.toolName === COMMAND_TOOL ? `<span class="hq-prompt" aria-hidden="true">$</span> ` : ""}${esc(request.detail)}</code>`
    : `<p class="hq-alert-what">${esc(summary)}</p>`;
  const explained = request.detail && summary && summary !== request.detail ? `<p class="hq-alert-summary">${esc(summary)}</p>` : "";
  return `<div class="hq-alert-body" data-pending="${esc(request.id)}">
      <div class="hq-alert-decision" data-decision-bar data-reason-field="${DENY_REASON_FIELD}">
      <div class="hq-alert-row">${command}
        <div class="hq-alert-actions">
          <button class="btn btn-sm btn-secondary" type="button" data-decide="${DECISION_ACTION.DENY}" aria-keyshortcuts="N">${PERMISSION_APPROVAL_TEXT.deny} <kbd aria-hidden="true">N</kbd></button>
          <button class="btn btn-sm btn-primary" type="button" data-decide="${DECISION_ACTION.ALLOW}" aria-keyshortcuts="A">${PERMISSION_APPROVAL_TEXT.allow} <kbd aria-hidden="true">A</kbd></button>
        </div>
      </div>${rememberRow(request)}
      <div class="field hq-alert-reason"><label for="${DENY_REASON_FIELD}">${PERMISSION_APPROVAL_TEXT.reasonLabel}</label><input class="input" id="${DENY_REASON_FIELD}" type="text" maxlength="${REASON_LIMIT}" autocomplete="off" placeholder="${esc(PERMISSION_APPROVAL_TEXT.reasonPlaceholder)}"></div>
      <div class="hq-alert-foot">${explained}${terminalButton(hasTerminal, PERMISSION_APPROVAL_TEXT.terminal)}</div>
      </div>
      <p class="pending-error" role="alert" hidden></p>
    </div>`;
}

// The plan lives in its own box, apart from the bar that decides it; only the bar's buttons and its own field answer the
// request. Approving takes a click: the plan has no A key, only N to keep planning.
function planBody(request, { hasTerminal }) {
  const approve = renderPlanApproveButtons({ canApprove: canApprovePlan(request), size: " btn-sm", whyId: PLAN_WHY_ID });
  return `<div class="hq-alert-body is-plan" data-pending="${esc(request.id)}">
      <article class="hq-plan md" aria-label="${PLAN_APPROVAL_TEXT.planLabel}" tabindex="0">${renderPlanContent(planOfRequest(request))}</article>
      <div class="hq-plan-decision" data-decision-bar data-reason-field="${PLAN_REASON_FIELD}">
        <div class="field"><label for="${PLAN_REASON_FIELD}">${PLAN_APPROVAL_TEXT.reasonLabel}</label><textarea class="textarea" id="${PLAN_REASON_FIELD}" rows="2" maxlength="${REASON_LIMIT}" autocomplete="off" placeholder="${esc(PLAN_APPROVAL_TEXT.reasonPlaceholder)}"></textarea></div>
        <div class="hq-alert-row">
          ${terminalButton(hasTerminal, PLAN_APPROVAL_TEXT.terminal)}
          <span class="spacer"></span>
          <button class="btn btn-sm btn-secondary" type="button" data-decide="${DECISION_ACTION.DENY}" aria-keyshortcuts="N">${PLAN_APPROVAL_TEXT.keepPlanning} <kbd aria-hidden="true">N</kbd></button>
          ${approve.buttons}
        </div>${approve.why}
      </div>
      <p class="pending-error" role="alert" hidden></p>
    </div>`;
}

function questionBody(request) {
  const [first, ...others] = request.questions ?? [];
  const more = others.length > 0 ? ` <span class="hq-muted">${esc(fillPhrase(TEXT.moreQuestions, { count: others.length }))}</span>` : "";
  return `<div class="hq-alert-body" data-pending="${esc(request.id)}">
      <div class="hq-alert-row"><p class="hq-alert-what">${esc(first ? shownQuestion(first.question) : toolSummaryText(request, { withServer: true }))}${more}</p>
        <button class="btn btn-sm btn-primary" type="button" data-open-agent="${esc(request.agentKey)}">${esc(TEXT.openToAnswer)}</button>
      </div>
      <p class="pending-error" role="alert" hidden></p>
    </div>`;
}

export function renderDecidedInDrawer(request) {
  return `<div class="hq-alert-body" data-pending="${esc(request.id)}"><p class="hq-alert-what hq-muted">${esc(TEXT.decideInDrawer)}</p></div>`;
}

export function renderAlertBody(request, { hasTerminal = true } = {}) {
  if (request.kind === QUESTION) return questionBody(request);
  return isPlanRequest(request) ? planBody(request, { hasTerminal }) : permissionBody(request, { hasTerminal });
}
