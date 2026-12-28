import * as en from "./en/agents-card.js";
import { inLanguage } from "./language.js";
import * as ptBr from "./pt-br/agents-card.js";

export const AGENTS_CARD_TEXT = inLanguage({ "pt-br": ptBr, en }).AGENTS_CARD_TEXT;
