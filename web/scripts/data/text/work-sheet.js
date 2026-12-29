import * as en from "./en/work-sheet.js";
import { inLanguage } from "./language.js";
import * as ptBr from "./pt-br/work-sheet.js";

const texts = inLanguage({ "pt-br": ptBr, en });

export const WORK_TABS_LABEL = texts.WORK_TABS_LABEL;
export const WORK_TAB_NAMES = texts.WORK_TAB_NAMES;
export const WORK_TAB_HINTS = texts.WORK_TAB_HINTS;
export const CHECKLIST_TEXT = texts.CHECKLIST_TEXT;
export const CHECKLIST_STATUS = texts.CHECKLIST_STATUS;
export const PLAN_TEXT = texts.PLAN_TEXT;
export const PLAN_LOADING = texts.PLAN_LOADING;
export const PLAN_STATES = texts.PLAN_STATES;
export const TESTS_TEXT = texts.TESTS_TEXT;
export const TEST_VERDICTS = texts.TEST_VERDICTS;
export const TEST_COUNTS = texts.TEST_COUNTS;
export const TEST_RUN_WITHOUT_COUNTS = texts.TEST_RUN_WITHOUT_COUNTS;
export const TEST_RUN_FALLBACK_LABEL = texts.TEST_RUN_FALLBACK_LABEL;
export const TEST_FILE_ACTIONS = texts.TEST_FILE_ACTIONS;
export const TEST_FILE_RESULTS = texts.TEST_FILE_RESULTS;
