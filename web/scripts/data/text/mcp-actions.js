import * as en from "./en/mcp-actions.js";
import { inLanguage } from "./language.js";
import * as ptBr from "./pt-br/mcp-actions.js";

const texts = inLanguage({ "pt-br": ptBr, en });

export const MCP_ACTIONS = texts.MCP_ACTIONS;
export const MCP_TEXT = texts.MCP_TEXT;
