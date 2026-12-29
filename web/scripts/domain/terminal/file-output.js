import { PROGRAM_INTENTS } from "../../data/command-programs.js";
import { ownValueOf } from "../shared/own-value.js";
import { programOf, splitShellSteps } from "./shell-steps.js";
import { shellWordsOf } from "./shell-words.js";
import { languageOfFile } from "./terminal-format.js";

const ERRORS_ASIDE = /\d>(?:&\d|\s*\S+)/g;
const WRITES_FILE = />/;
const SED_IN_PLACE = /\s-i/;
// What these print around the files is a line or two, such as a title between one file and the next.
const QUIET_INTENTS = new Set(["print", "list", "count"]);

function stepOutputOf(step) {
  const program = programOf(step).toLowerCase();
  if (!program) return { isQuiet: true };
  const text = step.text.replace(ERRORS_ASIDE, "");
  if (step.script || WRITES_FILE.test(text)) return null;
  const intentId = program === "sed" && !SED_IN_PLACE.test(text) ? "read" : ownValueOf(PROGRAM_INTENTS, program);
  if (QUIET_INTENTS.has(intentId)) return { isQuiet: true };
  if (intentId === "search") return { isSearch: true };
  if (intentId !== "read") return null;
  return { languages: shellWordsOf(text).slice(1).map(languageOfFile).filter(Boolean) };
}

/**
 * When all a command printed is what files have inside, says so, with their language when it is one: such a text goes
 * neither well nor wrong, whatever words it has. Null for any other command.
 */
export function fileOutputOf(command) {
  const outputs = splitShellSteps(command).map(stepOutputOf);
  if (outputs.length === 0 || outputs.includes(null) || outputs.every(({ isQuiet }) => isQuiet)) return null;
  if (outputs.some(({ isSearch }) => isSearch)) return { language: null };
  const languages = [...new Set(outputs.flatMap(({ languages: found = [] }) => found))];
  return languages.length === 0 ? null : { language: languages.length === 1 ? languages[0] : null };
}
