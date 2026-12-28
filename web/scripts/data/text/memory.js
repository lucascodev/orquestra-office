import * as en from "./en/memory.js";
import { inLanguage } from "./language.js";
import * as ptBr from "./pt-br/memory.js";

export const MEMORY_TEXT = inLanguage({ "pt-br": ptBr, en }).MEMORY_TEXT;
