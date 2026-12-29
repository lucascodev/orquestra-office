import * as en from "./en/rooms.js";
import { inLanguage } from "./language.js";
import * as ptBr from "./pt-br/rooms.js";

export const ROOMS_TEXT = inLanguage({ "pt-br": ptBr, en }).ROOMS_TEXT;
