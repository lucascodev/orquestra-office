import * as en from "./en/tool-summaries.js";
import { inLanguage } from "./language.js";
import * as ptBr from "./pt-br/tool-summaries.js";

export const TOOL_SUMMARIES = inLanguage({ "pt-br": ptBr, en }).TOOL_SUMMARIES;
