import { inLanguage } from "../../../data/text/language.js";
import * as en from "./en/toolbox.js";
import * as ptBr from "./pt-br/toolbox.js";

export const DEMO_TOOLS = inLanguage({ "pt-br": ptBr, en }).DEMO_TOOLS;
