import { INTERPRETERS } from "../../data/command-programs.js";
import { INTERPRETER_LANGUAGES } from "../../data/terminal-tools.js";
import { ownValueOf } from "../shared/own-value.js";
import { splitFilePath } from "./file-path.js";
import { programOf } from "./shell-steps.js";
import { shellWordsOf } from "./shell-words.js";
import { languageOfFile } from "./terminal-format.js";

const WRITES_TO = /(?:^|[^\d&])>>?\s*("[^"]+"|'[^']+'|[^\s<>&|;]+)/;
const TEE = "tee";

function fileWrittenBy(step) {
  const target = WRITES_TO.exec(step.text)?.[1];
  if (target) return shellWordsOf(target)[0];
  return programOf(step) === TEE ? shellWordsOf(step.text).slice(1).find((word) => !word.startsWith("-") && !word.startsWith("<")) ?? null : null;
}

// A heredoc keeps the word that closes it as its last line; it is the shell's, not the file's.
const bodyOf = ({ body, lineCount }) => body.split("\n").slice(0, lineCount).join("\n");

/** The texts a command carries inside it, such as a file written with cat or a Python script, each with its name and language. */
export function shellScriptsOf(steps) {
  return steps.filter((step) => step.script).map((step) => {
    const file = fileWrittenBy(step);
    const text = bodyOf(step.script);
    if (file) return { name: splitFilePath(file).name, language: languageOfFile(file), text };
    const program = programOf(step).toLowerCase();
    return { name: ownValueOf(INTERPRETERS, program) ?? program, language: ownValueOf(INTERPRETER_LANGUAGES, program) ?? null, text };
  });
}
