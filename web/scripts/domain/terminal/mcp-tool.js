import { MCP_SERVER_NAMES, MCP_SERVER_PREFIXES } from "../../data/mcp-servers.js";
import { MCP_ACTIONS } from "../../data/text/pt-br/mcp-actions.js";
import { ownValueOf } from "../shared/own-value.js";

const MCP_PREFIX = "mcp__";
const SEPARATOR = "__";
const WORD_BREAKS = /[_-]+/g;

const tidied = (text) => {
  const words = text.replace(WORD_BREAKS, " ").trim();
  return words ? `${words[0].toUpperCase()}${words.slice(1)}` : text;
};

function serverNameOf(serverId) {
  const known = ownValueOf(MCP_SERVER_NAMES, serverId);
  if (known) return known;
  const own = MCP_SERVER_PREFIXES.reduce((id, prefix) => id.replace(prefix, ""), serverId);
  return ownValueOf(MCP_SERVER_NAMES, own) ?? tidied(own);
}

const actionOf = (tool) => ownValueOf(MCP_ACTIONS, tool) ?? tidied(tool.replace(/^browser_/, "")).toLowerCase();

/** The server and the action of a tool an MCP server gives, as mcp__server__tool; null for any other tool. */
export function mcpToolOf(toolName) {
  if (typeof toolName !== "string" || !toolName.startsWith(MCP_PREFIX)) return null;
  const parts = toolName.slice(MCP_PREFIX.length).split(SEPARATOR);
  const tool = parts.pop() ?? "";
  const serverId = parts.join(SEPARATOR);
  if (!serverId || !tool) return null;
  return { serverId, server: serverNameOf(serverId), tool, action: actionOf(tool) };
}
