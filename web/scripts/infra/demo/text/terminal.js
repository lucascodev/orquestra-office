import { inLanguage } from "../../../data/text/language.js";
import * as en from "./en/terminal.js";
import * as ptBr from "./pt-br/terminal.js";

const texts = inLanguage({ "pt-br": ptBr, en });

export const DEMO_REPLY = texts.DEMO_REPLY;
export const DEMO_PARTIAL = texts.DEMO_PARTIAL;
export const DEMO_NOTES = texts.DEMO_NOTES;
export const DEMO_LOG = texts.DEMO_LOG;
export const DEMO_TERMINAL = texts.DEMO_TERMINAL;
