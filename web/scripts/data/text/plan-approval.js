import * as en from "./en/plan-approval.js";
import { inLanguage } from "./language.js";
import * as ptBr from "./pt-br/plan-approval.js";

const texts = inLanguage({ "pt-br": ptBr, en });

export const PLAN_INTENT = texts.PLAN_INTENT;
export const PLAN_APPROVAL_TEXT = texts.PLAN_APPROVAL_TEXT;
