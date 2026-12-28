import * as en from "./en/accounts.js";
import { inLanguage } from "./language.js";
import * as ptBr from "./pt-br/accounts.js";

export const ACCOUNTS_TEXT = inLanguage({ "pt-br": ptBr, en }).ACCOUNTS_TEXT;
