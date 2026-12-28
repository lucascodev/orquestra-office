import * as en from "./en/locale.js";
import { inLanguage } from "./language.js";
import * as ptBr from "./pt-br/locale.js";

export const LOCALE = inLanguage({ "pt-br": ptBr, en }).LOCALE;
