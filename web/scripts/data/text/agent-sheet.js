import * as en from "./en/agent-sheet.js";
import { inLanguage } from "./language.js";
import * as ptBr from "./pt-br/agent-sheet.js";

const texts = inLanguage({ "pt-br": ptBr, en });

export const AGENT_SHEET_TEXT = texts.AGENT_SHEET_TEXT;
export const DECISION_TEXT = texts.DECISION_TEXT;
