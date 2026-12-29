import { AGENT_ACTION } from "./agent-actions.js";

export function subagentStopEvent(actor, at) {
  return { ...actor, at, kind: "subagent-stop", status: "break", actionId: AGENT_ACTION.TASK_DELIVERED, subject: null, endsTurn: true };
}
