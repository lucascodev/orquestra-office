import * as en from "./en/library.js";
import { inLanguage } from "./language.js";
import * as ptBr from "./pt-br/library.js";

export const LIBRARY_TEXT = inLanguage({ "pt-br": ptBr, en }).LIBRARY_TEXT;
