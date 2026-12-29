import { inLanguage } from "../../../data/text/language.js";
import * as en from "./en/memory.js";
import * as ptBr from "./pt-br/memory.js";

export const DEMO_NOTES = inLanguage({ "pt-br": ptBr, en }).DEMO_NOTES;
