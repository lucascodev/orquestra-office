import * as en from "./en/places.js";
import { inLanguage } from "./language.js";
import * as ptBr from "./pt-br/places.js";

const texts = inLanguage({ "pt-br": ptBr, en });

export const AREA_NAMES = texts.AREA_NAMES;
export const THEME_NAMES = texts.THEME_NAMES;
export const STAFF_TAGS = texts.STAFF_TAGS;
export const MAP_TEXT = texts.MAP_TEXT;
