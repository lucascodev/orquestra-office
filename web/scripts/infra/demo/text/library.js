import { inLanguage } from "../../../data/text/language.js";
import * as en from "./en/library.js";
import * as ptBr from "./pt-br/library.js";

export const DEMO_DOCS = inLanguage({ "pt-br": ptBr, en }).DEMO_DOCS;
