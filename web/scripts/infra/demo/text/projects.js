import { inLanguage } from "../../../data/text/language.js";
import * as en from "./en/projects.js";
import * as ptBr from "./pt-br/projects.js";

export const DEMO_PROJECTS = inLanguage({ "pt-br": ptBr, en }).DEMO_PROJECTS;
