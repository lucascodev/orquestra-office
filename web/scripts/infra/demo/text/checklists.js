import { inLanguage } from "../../../data/text/language.js";
import * as en from "./en/checklists.js";
import * as ptBr from "./pt-br/checklists.js";

const texts = inLanguage({ "pt-br": ptBr, en });

export const NOTIFY_STEPS = texts.NOTIFY_STEPS;
export const CHECKOUT_STEPS = texts.CHECKOUT_STEPS;
export const PHYSICS_STEPS = texts.PHYSICS_STEPS;
