import * as en from "./en/agent-actions.js";
import { inLanguage } from "./language.js";
import * as ptBr from "./pt-br/agent-actions.js";

export const AGENT_ACTIONS = inLanguage({ "pt-br": ptBr, en }).AGENT_ACTIONS;
