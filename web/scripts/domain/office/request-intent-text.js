import { PLAN_INTENT } from "../../data/text/pt-br/plan-approval.js";
import { MCP_TEXT } from "../../data/text/pt-br/mcp-actions.js";
import { QUESTION_INTENT, REQUEST_INTENTS, TOOL_INTENT } from "../../data/text/pt-br/request-intents.js";
import { mcpToolOf } from "../terminal/mcp-tool.js";
import { ownValueOf } from "../shared/own-value.js";
import { fillPhrase } from "../text/fill-phrase.js";
import { isPlanRequest } from "../work-sheet/plan-request.js";

const QUESTION = "question";

// What the agent wants, said after its name: "Vitor quer rodar um comando".
export function requestIntentText(request) {
  const { kind, summaryId, subject = null, toolName = null } = request;
  if (isPlanRequest(request)) return PLAN_INTENT;
  const mcp = mcpToolOf(toolName);
  if (mcp) return fillPhrase(MCP_TEXT.intent, { server: mcp.server, action: mcp.action, subject: summaryId ? subject : null });
  const phrase = summaryId ? ownValueOf(REQUEST_INTENTS, summaryId) : undefined;
  if (phrase) return fillPhrase(phrase, { subject });
  if (kind === QUESTION) return QUESTION_INTENT;
  return fillPhrase(TOOL_INTENT, { subject: toolName });
}
