import * as en from "./en/devices.js";
import { inLanguage } from "./language.js";
import * as ptBr from "./pt-br/devices.js";

const texts = inLanguage({ "pt-br": ptBr, en });

export const DEVICES_TEXT = texts.DEVICES_TEXT;
export const SECURITY_TEXT = texts.SECURITY_TEXT;
