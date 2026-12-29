// The minimal contract with hooks/office-decision.mjs: the script, not the collector, writes what Claude Code reads.
export const NO_PERMISSION_DECISION = Object.freeze({ decision: null });
export const NO_ANSWERS = Object.freeze({ answers: null });

export function permissionDecisionOf(answer) {
  if (!answer) return NO_PERMISSION_DECISION;
  if (answer.behavior !== "allow") return { decision: { behavior: "deny", message: answer.message ?? "" } };
  return { decision: { behavior: "allow", ...(answer.remember === true && { remember: true }), ...(answer.mode && { mode: answer.mode }) } };
}

export const answersOf = (answer) => (answer ? { answers: answer.answers } : NO_ANSWERS);

export const queuedMessagesOf = (messages) => ({ messages });
