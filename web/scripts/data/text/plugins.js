import * as en from "./en/plugins.js";
import { inLanguage } from "./language.js";
import * as ptBr from "./pt-br/plugins.js";

export const PLUGINS_TEXT = inLanguage({ "pt-br": ptBr, en }).PLUGINS_TEXT;
