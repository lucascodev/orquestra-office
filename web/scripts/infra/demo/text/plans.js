import { inLanguage } from "../../../data/text/language.js";
import * as en from "./en/plans.js";
import * as ptBr from "./pt-br/plans.js";

const texts = inLanguage({ "pt-br": ptBr, en });

export const NOTIFY_PLAN = texts.NOTIFY_PLAN;
export const NOTIFY_PLAN_FIRST = texts.NOTIFY_PLAN_FIRST;
export const LANDING_PLAN = texts.LANDING_PLAN;
export const LANDING_REVISION = texts.LANDING_REVISION;
