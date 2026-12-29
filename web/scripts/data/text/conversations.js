import * as en from "./en/conversations.js";
import { inLanguage } from "./language.js";
import * as ptBr from "./pt-br/conversations.js";

export const CONVERSATIONS = inLanguage({ "pt-br": ptBr, en }).CONVERSATIONS;
