import { DECISION_TEXT } from "../../data/text/pt-br/agent-sheet.js";
import { PERMISSION_APPROVAL_TEXT } from "../../data/text/pt-br/permission-approval.js";
import { PLAN_APPROVAL_TEXT } from "../../data/text/pt-br/plan-approval.js";
import { DECISION_ACTION } from "../../domain/office/decision-body.js";
import { fillPhrase } from "../../domain/text/fill-phrase.js";
import { toolLabelOf } from "../../domain/terminal/terminal-format.js";
import { toolSummaryText } from "../../domain/terminal/tool-summary-text.js";
import { canApprovePlan, isPlanRequest, planOfRequest } from "../../domain/work-sheet/plan-request.js";
import { esc } from "../shared/escape-html.js";
import { clockTime } from "../shared/format.js";
import { renderPlanApproveButtons } from "../shared/plan-approve-buttons.js";
import { renderRememberedRules } from "../shared/remembered-rules.js";
import { renderPlanContent } from "../shared/plan-content.js";
import { shownQuestion } from "../shared/shown-question.js";

const FAILED_DECISION_ALERT = `<p class="pending-error" role="alert" hidden></p>`;
const DENY_REASON_FIELD = "deny-reason";
const PLAN_REASON_FIELD = "plan-reason";
const PLAN_WHY_ID = "plan-why";
const REASON_LIMIT = 1000;

// A session the runner opened has no terminal to send a request back to, so it gets no such button.
const terminalButton = (hasTerminal, label) =>
  (hasTerminal ? `<button class="btn btn-ghost" type="button" data-decide="${DECISION_ACTION.TERMINAL}">${label}</button>` : "");

function allowAlwaysButton(request) {
  if (!request.rememberRules?.length) return "";
  return `<button class="btn btn-secondary" type="button" data-decide="${DECISION_ACTION.ALLOW_ALWAYS}">${PERMISSION_APPROVAL_TEXT.allowAlways}</button>`;
}

function permissionCard(request, agentName, { hasTerminal }) {
  return `<h3 class="card-title">${esc(fillPhrase(DECISION_TEXT.wantsToUse, { name: agentName, tool: toolLabelOf(request.toolName ?? "") }))}</h3>
    <p class="pending-what">${esc(toolSummaryText(request, { withServer: true }))}</p>
    ${request.detail ? `<pre class="mono pending-detail">${esc(request.detail)}</pre>` : ""}
    <div class="pending-decision" data-decision-bar data-reason-field="${DENY_REASON_FIELD}">${renderRememberedRules(request.rememberRules)}
    <div class="field"><label for="${DENY_REASON_FIELD}">${PERMISSION_APPROVAL_TEXT.reasonLabel}</label><input class="input" id="${DENY_REASON_FIELD}" type="text" maxlength="${REASON_LIMIT}" autocomplete="off" placeholder="${esc(PERMISSION_APPROVAL_TEXT.reasonPlaceholder)}"></div>
    <div class="pending-actions">
      ${terminalButton(hasTerminal, PERMISSION_APPROVAL_TEXT.terminal)}
      <span class="spacer"></span>
      <button class="btn btn-secondary" type="button" data-decide="${DECISION_ACTION.DENY}">${PERMISSION_APPROVAL_TEXT.deny}</button>
      ${allowAlwaysButton(request)}
      <button class="btn btn-primary" type="button" data-decide="${DECISION_ACTION.ALLOW}">${PERMISSION_APPROVAL_TEXT.allow}</button>
    </div>
    </div>`;
}

function questionBlock(item, index) {
  const options = item.options.map((option) => `<button type="button" class="choice" aria-pressed="false" data-option="${esc(option.label)}">
      <b>${esc(option.label)}</b>${option.description ? `<span>${esc(option.description)}</span>` : ""}</button>`).join("");
  return `<fieldset class="question" data-question="${esc(item.question)}" data-multi="${item.multiSelect}">
    <legend>${item.header ? `<span class="badge">${esc(item.header)}</span>` : ""}<span>${esc(shownQuestion(item.question))}</span></legend>
    <div class="choices">${options}</div>
    <div class="field"><label for="other-${index}">${esc(DECISION_TEXT.otherAnswer)}</label><input class="input" id="other-${index}" type="text" maxlength="1000" autocomplete="off"></div>
  </fieldset>`;
}

function questionCard(request, agentName, { hasTerminal }) {
  return `<h3 class="card-title">${esc(fillPhrase(DECISION_TEXT.hasQuestion, { name: agentName }))}</h3>
    <div class="pending-decision" data-decision-bar>
    ${request.questions.map(questionBlock).join("")}
    <div class="pending-actions">
      ${hasTerminal ? `<button class="btn btn-ghost" type="button" data-decide="${DECISION_ACTION.TERMINAL}">${esc(DECISION_TEXT.answerInTerminal)}</button>` : ""}
      <span class="spacer"></span>
      <button class="btn btn-primary" type="button" data-decide="${DECISION_ACTION.ANSWER}">${esc(DECISION_TEXT.sendAnswer)}</button>
    </div>
    </div>`;
}

// As in the alert, the plan sits apart from the bar that decides it, and approving it has no key.
function planCard(request, agentName, { hasTerminal }) {
  const approve = renderPlanApproveButtons({ canApprove: canApprovePlan(request), whyId: PLAN_WHY_ID });
  return `<h3 class="card-title">${esc(fillPhrase(PLAN_APPROVAL_TEXT.title, { name: agentName }))}</h3>
    <article class="pending-plan md" aria-label="${PLAN_APPROVAL_TEXT.planLabel}" tabindex="0">${renderPlanContent(planOfRequest(request))}</article>
    <div class="pending-decision" data-decision-bar data-reason-field="${PLAN_REASON_FIELD}">
    <div class="field"><label for="${PLAN_REASON_FIELD}">${PLAN_APPROVAL_TEXT.reasonLabel}</label><textarea class="textarea" id="${PLAN_REASON_FIELD}" rows="2" maxlength="${REASON_LIMIT}" autocomplete="off" placeholder="${esc(PLAN_APPROVAL_TEXT.reasonPlaceholder)}"></textarea></div>
    <div class="pending-actions">
      ${terminalButton(hasTerminal, PLAN_APPROVAL_TEXT.terminal)}
      <span class="spacer"></span>
      <button class="btn btn-secondary" type="button" data-decide="${DECISION_ACTION.DENY}">${PLAN_APPROVAL_TEXT.keepPlanning}</button>
      ${approve.buttons}
    </div>${approve.why}
    </div>`;
}

function cardBody(request, agentName, options) {
  if (request.kind === "question") return questionCard(request, agentName, options);
  return isPlanRequest(request) ? planCard(request, agentName, options) : permissionCard(request, agentName, options);
}

export function renderPendingCard(request, agentName, { hasTerminal = true } = {}) {
  return `<section class="card pending-card" data-pending="${esc(request.id)}">
    <p class="pending-flag"><span aria-hidden="true">●</span> ${esc(fillPhrase(hasTerminal ? DECISION_TEXT.waitingWithTerminal : DECISION_TEXT.waitingWithoutTerminal, { time: clockTime(request.expiresAt) }))}</p>
    ${cardBody(request, agentName, { hasTerminal })}
    ${FAILED_DECISION_ALERT}
  </section>`;
}
