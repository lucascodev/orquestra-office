import * as en from "./en/composer.js";
import { inLanguage } from "./language.js";
import * as ptBr from "./pt-br/composer.js";

export const COMPOSER_TEXT = inLanguage({ "pt-br": ptBr, en }).COMPOSER_TEXT;
