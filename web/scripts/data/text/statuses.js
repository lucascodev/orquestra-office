import * as en from "./en/statuses.js";
import { inLanguage } from "./language.js";
import * as ptBr from "./pt-br/statuses.js";

export const STATUS_TEXT = inLanguage({ "pt-br": ptBr, en }).STATUS_TEXT;
