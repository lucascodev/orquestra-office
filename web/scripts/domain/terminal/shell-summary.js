import { clipText } from "../text/clip-text.js";
import { shellCommandOf } from "./shell-steps.js";

const HEADLINE_LIMIT = 140;
const OTHER_PROGRAMS_SHOWN = 4;
const SPACES = /\s+/g;

const firstLineOf = (text) => text.split("\n").map((line) => line.trim()).find(Boolean) ?? "";

/**
 * What a command line says at a glance: the first step it runs, the folder it moved to, the script it fed through a
 * heredoc and the other programs the chain runs after the first.
 */
export function shellSummaryOf(command) {
  const { folder, steps, programs } = shellCommandOf(command);
  const first = steps[0];
  const headline = first ? clipText(firstLineOf(first.text).replace(SPACES, " "), HEADLINE_LIMIT) : "";
  const scriptLineCount = steps.find((step) => step.script)?.script.lineCount ?? null;
  const otherPrograms = [...new Set(programs.slice(1))].filter((program) => program !== programs[0]).slice(0, OTHER_PROGRAMS_SHOWN);
  return { headline, folder, scriptLineCount, otherStepCount: Math.max(0, steps.length - 1), otherPrograms, steps };
}
