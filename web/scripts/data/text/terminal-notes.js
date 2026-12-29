import * as en from "./en/terminal-notes.js";
import { inLanguage } from "./language.js";
import * as ptBr from "./pt-br/terminal-notes.js";

const texts = inLanguage({ "pt-br": ptBr, en });

export const TERMINAL_NOTES = texts.TERMINAL_NOTES;
export const ANSWER_SEPARATOR = texts.ANSWER_SEPARATOR;
