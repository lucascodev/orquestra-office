import * as en from "./en/thoughts.js";
import { inLanguage } from "./language.js";
import * as ptBr from "./pt-br/thoughts.js";

export const THOUGHTS = inLanguage({ "pt-br": ptBr, en }).THOUGHTS;
