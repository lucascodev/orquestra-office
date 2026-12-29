import { summarizeTool } from "../../../collector/src/shared/claude/summarize-tool.js";
import { ENTRY_TEXT } from "../../../collector/src/shared/terminal/entry-text-ids.js";

// Without a prompt tool, `claude -p` drops the tools that ask you something, ExitPlanMode and AskUserQuestion among them,
// so a session in plan mode could never ask for approval. With stdio as the prompt tool they stay, and Claude Code asks
// this process on stdin whatever the office hooks left undecided.
export const PERMISSION_PROMPT_ARGS = Object.freeze(["--permission-prompt-tool", "stdio"]);

const CAN_USE_TOOL = "can_use_tool";
// Read by the agent: the runner has no terminal to decide in, so an undecided request is refused and the agent is told why.
const NO_DECISION_MESSAGE = "Ninguém decidiu este pedido no Orquestra Office, então ele foi negado. Se ainda precisar, peça de novo.";

/** The tool call Claude Code asks this process about, which means the office hooks gave it no decision. */
export function undecidedToolOf(event) {
  if (event?.type !== "control_request" || event.request?.subtype !== CAN_USE_TOOL || typeof event.request_id !== "string") return null;
  return { requestId: event.request_id, toolName: String(event.request.tool_name ?? ""), input: event.request.input ?? {} };
}

export const refusalOf = (requestId) => ({
  type: "control_response",
  response: { subtype: "success", request_id: requestId, response: { behavior: "deny", message: NO_DECISION_MESSAGE } },
});

export function refusalEntryOf({ toolName, input }) {
  const { summaryId, subject } = summarizeTool(toolName, input);
  return { type: "entry", entry: { kind: "note", textId: ENTRY_TEXT.PERMISSION_DENIED, toolName, summaryId, subject, detail: "" } };
}
