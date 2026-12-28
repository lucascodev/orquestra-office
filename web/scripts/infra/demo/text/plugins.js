import { inLanguage } from "../../../data/text/language.js";
import * as en from "./en/plugins.js";
import * as ptBr from "./pt-br/plugins.js";

export const DEMO_PLUGINS = inLanguage({ "pt-br": ptBr, en }).DEMO_PLUGINS;
