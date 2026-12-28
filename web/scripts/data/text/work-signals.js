import * as en from "./en/work-signals.js";
import { inLanguage } from "./language.js";
import * as ptBr from "./pt-br/work-signals.js";

export const WORK_SIGNALS = inLanguage({ "pt-br": ptBr, en }).WORK_SIGNALS;
