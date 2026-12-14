const ANSWER_SEPARATOR = ", ";

// What each decide button in a request asks for. Allowing for good and the plan's two approvals are closed choices: the
// hook, not the page, turns them into what Claude Code reads.
export const DECISION_ACTION = Object.freeze({
  ALLOW: "allow",
  ALLOW_ALWAYS: "allow-always",
  DENY: "deny",
  ANSWER: "answer",
  TERMINAL: "terminal",
  PLAN_ACCEPTING_EDITS: "plan-accepting-edits",
  PLAN_REVIEWING_EDITS: "plan-reviewing-edits",
});

const CHOSEN_BODIES = Object.freeze({
  [DECISION_ACTION.ALLOW]: { behavior: "allow" },
  [DECISION_ACTION.ALLOW_ALWAYS]: { behavior: "allow", remember: true },
  [DECISION_ACTION.TERMINAL]: { behavior: "terminal" },
  [DECISION_ACTION.PLAN_ACCEPTING_EDITS]: { behavior: "allow", mode: "acceptEdits" },
  [DECISION_ACTION.PLAN_REVIEWING_EDITS]: { behavior: "allow", mode: "default" },
});

function answerOf({ picked, other }) {
  return [...picked, other.trim()].filter(Boolean).join(ANSWER_SEPARATOR);
}

function answersOf(questions) {
  const answers = {};
  for (const question of questions) {
    const answer = answerOf(question);
    if (!answer) return null;
    answers[question.question] = answer;
  }
  return answers;
}

export function buildDecision(action, { questions = [], reason = "" } = {}) {
  if (action === DECISION_ACTION.ANSWER) {
    const answers = answersOf(questions);
    return answers && { answers };
  }
  if (action === DECISION_ACTION.DENY) return { behavior: "deny", message: reason.trim() };
  return Object.hasOwn(CHOSEN_BODIES, action) ? { ...CHOSEN_BODIES[action] } : null;
}
