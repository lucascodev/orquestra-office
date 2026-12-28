import * as en from "./en/request-intents.js";
import { inLanguage } from "./language.js";
import * as ptBr from "./pt-br/request-intents.js";

const texts = inLanguage({ "pt-br": ptBr, en });

export const QUESTION_INTENT = texts.QUESTION_INTENT;
export const TOOL_INTENT = texts.TOOL_INTENT;
export const REQUEST_INTENTS = texts.REQUEST_INTENTS;
