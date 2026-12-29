import * as en from "./en/page.js";
import { inLanguage } from "./language.js";
import * as ptBr from "./pt-br/page.js";

export const PAGE_TEXT = inLanguage({ "pt-br": ptBr, en }).PAGE_TEXT;
