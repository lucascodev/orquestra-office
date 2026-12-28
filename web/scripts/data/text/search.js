import * as en from "./en/search.js";
import { inLanguage } from "./language.js";
import * as ptBr from "./pt-br/search.js";

export const SEARCH_TEXT = inLanguage({ "pt-br": ptBr, en }).SEARCH_TEXT;
