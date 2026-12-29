import * as en from "./en/notices.js";
import { inLanguage } from "./language.js";
import * as ptBr from "./pt-br/notices.js";

export const NOTICES_TEXT = inLanguage({ "pt-br": ptBr, en }).NOTICES_TEXT;
