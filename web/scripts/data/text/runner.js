import * as en from "./en/runner.js";
import { inLanguage } from "./language.js";
import * as ptBr from "./pt-br/runner.js";

export const RUNNER_TEXT = inLanguage({ "pt-br": ptBr, en }).RUNNER_TEXT;
