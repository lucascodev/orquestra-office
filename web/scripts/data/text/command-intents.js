import * as en from "./en/command-intents.js";
import { inLanguage } from "./language.js";
import * as ptBr from "./pt-br/command-intents.js";

export const COMMAND_INTENTS = inLanguage({ "pt-br": ptBr, en }).COMMAND_INTENTS;
