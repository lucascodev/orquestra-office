import { inLanguage } from "../../../data/text/language.js";
import * as en from "./en/world.js";
import * as ptBr from "./pt-br/world.js";

const texts = inLanguage({ "pt-br": ptBr, en });

export const DEMO_ACCOUNTS = texts.DEMO_ACCOUNTS;
export const DEMO_DEVICES = texts.DEMO_DEVICES;
export const DEMO_REQUESTS = texts.DEMO_REQUESTS;
export const SHOWCASE_LABELS = texts.SHOWCASE_LABELS;
