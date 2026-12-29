import * as en from "./en/changes.js";
import { inLanguage } from "./language.js";
import * as ptBr from "./pt-br/changes.js";

export const CHANGES_TEXT = inLanguage({ "pt-br": ptBr, en }).CHANGES_TEXT;
