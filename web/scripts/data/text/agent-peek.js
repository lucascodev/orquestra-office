import * as en from "./en/agent-peek.js";
import { inLanguage } from "./language.js";
import * as ptBr from "./pt-br/agent-peek.js";

export const PEEK_TEXT = inLanguage({ "pt-br": ptBr, en }).PEEK_TEXT;
