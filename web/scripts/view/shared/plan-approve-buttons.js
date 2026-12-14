import { PLAN_APPROVAL_TEXT } from "../../data/text/pt-br/plan-approval.js";
import { DECISION_ACTION } from "../../domain/office/decision-body.js";

// The two ways the terminal offers to approve a plan, and the line that explains why they are off when the plan arrived
// cut or not at all. The explanation sits in the bar and is tied to both buttons, so a screen reader hears it on each.
export function renderPlanApproveButtons({ canApprove, size = "", whyId }) {
  const off = canApprove ? "" : ` disabled aria-describedby="${whyId}"`;
  const button = (kind, action, label) => `<button class="btn${size} ${kind}" type="button" data-decide="${action}"${off}>${label}</button>`;
  return {
    buttons: `<span class="plan-approvals">${button("btn-secondary", DECISION_ACTION.PLAN_REVIEWING_EDITS, PLAN_APPROVAL_TEXT.approveReviewingEdits)}`
      + `${button("btn-primary", DECISION_ACTION.PLAN_ACCEPTING_EDITS, PLAN_APPROVAL_TEXT.approveAcceptingEdits)}</span>`,
    why: canApprove ? "" : `<p class="plan-why" id="${whyId}">${PLAN_APPROVAL_TEXT.approveInTerminal}</p>`,
  };
}
