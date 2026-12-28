import { inLanguage } from "../../../data/text/language.js";
import * as en from "./en/recent-sessions.js";
import * as ptBr from "./pt-br/recent-sessions.js";

export const DEMO_CONVERSATIONS = inLanguage({ "pt-br": ptBr, en }).DEMO_CONVERSATIONS;
