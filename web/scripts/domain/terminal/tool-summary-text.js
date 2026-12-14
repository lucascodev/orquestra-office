import { MCP_TEXT } from "../../data/text/pt-br/mcp-actions.js";
import { TOOL_SUMMARIES } from "../../data/text/pt-br/tool-summaries.js";
import { ownValueOf } from "../shared/own-value.js";
import { clipText } from "../text/clip-text.js";
import { fillPhrase } from "../text/fill-phrase.js";
import { mcpToolOf } from "./mcp-tool.js";

const SUMMARY_LIMIT = 160;
const MCP_ACTION = "mcp-action";

const SERVER_SEPARATOR = " · ";

// In the history the server shows in the tool column, so the summary leaves it out; a request or a note has no such column
// and asks for it with withServer.
export function toolSummaryText({ summaryId, subject, summary, toolName }, { withServer = false } = {}) {
  // Entries kept before the collector summed MCP calls up carry no summary, and still read by their server and action.
  const mcp = summaryId === MCP_ACTION || !summaryId ? mcpToolOf(toolName) : null;
  if (mcp) {
    const text = fillPhrase(MCP_TEXT.summary, { action: mcp.action, subject });
    return clipText(withServer ? `${mcp.server}${SERVER_SEPARATOR}${text}` : text, SUMMARY_LIMIT);
  }
  const phrase = summaryId ? ownValueOf(TOOL_SUMMARIES, summaryId) : undefined;
  return phrase ? clipText(fillPhrase(phrase, { subject }), SUMMARY_LIMIT) : (summary ?? "");
}
