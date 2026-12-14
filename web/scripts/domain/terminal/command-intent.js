import { INTERPRETERS, PROGRAM_INTENTS, SUBCOMMAND_INTENTS } from "../../data/command-programs.js";
import { shellWordsOf } from "./shell-words.js";

const ENV_ASSIGNMENT = /^[A-Za-z_]\w*=/;
const WRAPPERS = new Set(["sudo", "npx", "pnpx", "bunx", "env", "time", "nohup", "command"]);
const EXECUTABLE_EXTENSION = /\.(exe|cmd|bat|ps1)$/;
// Flags that take the next word as their value, by program; elsewhere -n or -p are plain switches.
const SEARCH_VALUE_FLAGS = new Set(["-e", "--regexp", "-t", "--type", "-g", "--glob", "-A", "-B", "-C", "-m", "--max-count"]);
const VALUE_FLAGS_BY_PROGRAM = {
  head: new Set(["-n", "--lines", "-c", "--bytes"]), tail: new Set(["-n", "--lines", "-c", "--bytes"]),
  grep: SEARCH_VALUE_FLAGS, rg: SEARCH_VALUE_FLAGS, ag: SEARCH_VALUE_FLAGS,
  cargo: new Set(["-p", "--package", "--bin", "--features"]), git: new Set(["-C", "-c"]),
  sed: new Set(["-e", "--expression", "-f"]),
};
const NO_VALUE_FLAGS = new Set();
const BASIC_ALTERNATIVE = /\\\|/g;
const EXTENDED_ALTERNATIVE = /(?<!\\)\|/g;
const EXTENDED_SEARCHES = new Set(["rg", "ag"]);
const EXTENDED_FLAGS = new Set(["-E", "-P", "--extended-regexp", "--perl-regexp"]);
const FLAGS_WITH_A_PATTERN = new Set(["-e", "--regexp"]);
const NUMBER = /^\d+([,.]\d+)?p?$/;
const FILES_SHOWN = 2;
const PATTERN_LIMIT = 50;
const SEARCH_PROGRAMS = new Set(["grep", "rg", "ag", "findstr", "select-string"]);

const programNameOf = (word) => String(word ?? "").split(/[\\/]/).at(-1).toLowerCase().replace(EXECUTABLE_EXTENSION, "");
const baseNameOf = (path) => path.replace(/[\\/]+$/, "").split(/[\\/]/).at(-1);
const isFlag = (word) => word.startsWith("-") && word.length > 1;

function commandWordsOf(text) {
  const words = shellWordsOf(text).filter((word) => !ENV_ASSIGNMENT.test(word));
  while (words.length && WRAPPERS.has(programNameOf(words[0]))) words.shift();
  return words;
}

// The words that are not flags nor the values of flags; numbers such as line counts are dropped too.
function positionalOf(args, program, { keepsNumbers = false } = {}) {
  const valueFlags = VALUE_FLAGS_BY_PROGRAM[program] ?? NO_VALUE_FLAGS;
  const positional = [];
  for (let index = 0; index < args.length; index += 1) {
    const word = args[index];
    if (valueFlags.has(word)) index += 1;
    else if (!isFlag(word) && (keepsNumbers || !NUMBER.test(word))) positional.push(word);
  }
  return positional;
}

function filesText(paths) {
  if (!paths.length) return null;
  const names = paths.slice(0, FILES_SHOWN).map(baseNameOf);
  return paths.length > FILES_SHOWN ? `${names.join(", ")} +${paths.length - FILES_SHOWN}` : names.join(", ");
}

// "a\\|b" in grep, or "a|b" in rg and grep -E, reads as "a | b": the alternatives, without the regex syntax.
function patternOf(args, program) {
  const flagged = args.findIndex((word) => FLAGS_WITH_A_PATTERN.has(word));
  const raw = flagged >= 0 ? args[flagged + 1] : positionalOf(args, program, { keepsNumbers: true })[0];
  if (!raw) return null;
  const isExtended = EXTENDED_SEARCHES.has(program) || args.some((word) => EXTENDED_FLAGS.has(word));
  const pattern = raw.replace(isExtended ? EXTENDED_ALTERNATIVE : BASIC_ALTERNATIVE, " | ");
  return pattern.length > PATTERN_LIMIT ? `${pattern.slice(0, PATTERN_LIMIT)}…` : pattern;
}

function hostOf(args) {
  const url = args.find((word) => /^https?:\/\//.test(word));
  try {
    return url ? new URL(url).host : null;
  } catch {
    return null;
  }
}

const intent = (intentId, subject = null) => ({ intentId, subject });

function interpreterIntent(program, args, step) {
  if (step.script || args.includes("-c") || args.includes("-e")) return intent("script", INTERPRETERS[program]);
  const file = positionalOf(args, program)[0];
  return file ? intent("runFile", baseNameOf(file)) : intent("script", INTERPRETERS[program]);
}

function subcommandIntent(program, args) {
  const [subcommand, target] = positionalOf(args, program);
  const intentId = SUBCOMMAND_INTENTS[program][subcommand];
  if (program === "git") return intentId ? intent(intentId) : intent("gitOther", subcommand ?? null);
  if (!intentId) return null;
  return intentId === "runScript" ? intent(intentId, target ?? null) : intent(intentId);
}

// The first plain word of sed is its script, unless -e gave it; the file comes after.
function sedIntent(args) {
  const words = positionalOf(args, "sed", { keepsNumbers: true });
  const hasScriptFlag = args.some((word) => word === "-e" || word === "--expression");
  const file = (hasScriptFlag ? words : words.slice(1)).at(-1);
  if (args.some((word) => word.startsWith("-i"))) return intent("editInPlace", file ? baseNameOf(file) : null);
  return args.includes("-n") ? intent("readPart", file ? baseNameOf(file) : null) : null;
}

function programIntent(program, args) {
  const intentId = PROGRAM_INTENTS[program];
  if (!intentId) return null;
  if (SEARCH_PROGRAMS.has(program)) return intent(intentId, patternOf(args, program));
  if (intentId === "request") return intent(intentId, hostOf(args));
  if (intentId === "print") return intent(intentId);
  const positional = positionalOf(args, program);
  if (intentId === "list" || intentId === "find") return intent(intentId, positional[0] ? baseNameOf(positional[0]) : null);
  return intent(intentId, filesText(positional));
}

/** What one step of a command does, as an intent id of the command intents and the thing it works on, or null. */
export function commandIntentOf(step) {
  const [first, ...args] = commandWordsOf(step?.text);
  const program = programNameOf(first);
  if (!program) return null;
  if (Object.hasOwn(INTERPRETERS, program)) return interpreterIntent(program, args, step);
  if (Object.hasOwn(SUBCOMMAND_INTENTS, program)) return subcommandIntent(program, args);
  if (program === "sed") return sedIntent(args);
  if (program === "docker") return intent("docker", positionalOf(args, program)[0] ?? null);
  return Object.hasOwn(PROGRAM_INTENTS, program) ? programIntent(program, args) : null;
}
