import { clipText } from "../text/clip-text.js";
import { commandIntentOf } from "./command-intent.js";
import { programOf, shellCommandOf } from "./shell-steps.js";

const HEADLINE_LIMIT = 140;
const OTHER_PROGRAMS_SHOWN = 4;
const SPACES = /\s+/g;

const firstLineOf = (text) => text.split("\n").map((line) => line.trim()).find(Boolean) ?? "";

/**
 * What a command line says at a glance: what its first program does in words, that program's line, the folder it moved
 * to, the script it fed through a heredoc and the other programs the chain runs after it.
 */
export function shellSummaryOf(command) {
  const { folder, steps, programs } = shellCommandOf(command);
  const lead = steps.find((step) => programOf(step)) ?? steps[0];
  const headline = lead ? clipText(firstLineOf(lead.text).replace(SPACES, " "), HEADLINE_LIMIT) : "";
  const otherPrograms = programs.slice(1);
  return {
    headline,
    intent: lead ? commandIntentOf(lead) : null,
    folder,
    scriptLineCount: lead?.script ? lead.script.lineCount : null,
    otherStepCount: otherPrograms.length,
    otherPrograms: [...new Set(otherPrograms)].slice(0, OTHER_PROGRAMS_SHOWN),
    steps,
  };
}
