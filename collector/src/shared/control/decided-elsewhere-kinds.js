// What the agent did next can tell that a held request was already decided in the terminal.
export const DECIDED_ELSEWHERE = Object.freeze({
  // The tool ran or failed: the request for that same call is over.
  TOOL_FINISHED: "tool-finished",
  // The agent's turn ended: nothing it asked for is still waiting.
  TURN_ENDED: "turn-ended",
  // The session closed: nothing any of its agents asked for is still waiting.
  SESSION_ENDED: "session-ended",
  // The agent asked to approve a plan again: its earlier plan was answered.
  PLAN_ASKED_AGAIN: "plan-asked-again",
});
