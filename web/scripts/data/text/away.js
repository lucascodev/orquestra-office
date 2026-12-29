import * as en from "./en/away.js";
import { inLanguage } from "./language.js";
import * as ptBr from "./pt-br/away.js";

export const AWAY_TEXT = inLanguage({ "pt-br": ptBr, en }).AWAY_TEXT;
