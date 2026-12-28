import * as en from "./en/terminal-history.js";
import { inLanguage } from "./language.js";
import * as ptBr from "./pt-br/terminal-history.js";

export const HISTORY_TEXT = inLanguage({ "pt-br": ptBr, en }).HISTORY_TEXT;
