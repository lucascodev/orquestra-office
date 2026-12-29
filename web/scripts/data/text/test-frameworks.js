import * as en from "./en/test-frameworks.js";
import { inLanguage } from "./language.js";
import * as ptBr from "./pt-br/test-frameworks.js";

export const TEST_FRAMEWORKS = inLanguage({ "pt-br": ptBr, en }).TEST_FRAMEWORKS;
