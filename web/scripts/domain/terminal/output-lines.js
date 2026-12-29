import { fileOutputOf } from "./file-output.js";
import { GIT_KIND, gitKindOf } from "./git-command.js";
import { linesOf } from "./line-preview.js";
import { outputToneOf } from "./output-tone.js";

export const LINE_TONE = Object.freeze({ ADD: "add", DEL: "del", HUNK: "hunk", META: "meta", CHANGED: "changed" });

const FAILED = "failed";
const DIFF_META = /^(diff --git |index |--- |\+\+\+ |new file mode|deleted file mode|similarity index|rename (from|to) )/;
// " M a.js", "?? b.js", "A  c.js", as git status --short prints them.
const STATUS_LINE = /^\s?([MADRCU?!]{1,2})\s+\S/;
const STATUS_TONES = { "?": LINE_TONE.ADD, A: LINE_TONE.ADD, D: LINE_TONE.DEL, M: LINE_TONE.CHANGED, R: LINE_TONE.CHANGED };

function diffToneOf(line) {
  if (DIFF_META.test(line)) return LINE_TONE.META;
  if (line.startsWith("@@")) return LINE_TONE.HUNK;
  if (line.startsWith("+")) return LINE_TONE.ADD;
  return line.startsWith("-") ? LINE_TONE.DEL : null;
}

function statusToneOf(line) {
  const mark = STATUS_LINE.exec(line)?.[1];
  return mark ? STATUS_TONES[mark.replace(/\s/g, "")[0]] ?? null : null;
}

function toneReaderOf(detail, result) {
  const kind = gitKindOf(detail);
  if (kind === GIT_KIND.DIFF) return (text) => diffToneOf(text) ?? outputToneOf(text);
  if (kind === GIT_KIND.STATUS) return (text) => statusToneOf(text) ?? outputToneOf(text);
  return result !== FAILED && fileOutputOf(detail) ? () => null : outputToneOf;
}

/**
 * The lines of a command's output as the history shows them: each with its tone, read as git reads its own output when
 * the command is a diff or a status, and a gap where the collector left lines out, with how many. What is inside a file has no tone: code that handles an error is not one.
 */
export function outputLinesOf({ output, outputGap = null, detail = "", result = null }) {
  const toneOf = toneReaderOf(detail, result);
  const lines = linesOf(output).map((text) => ({ text, tone: toneOf(text) }));
  if (!outputGap || !Number.isInteger(outputGap.afterLine) || !(outputGap.skippedLines > 0)) return lines;
  return lines.toSpliced(outputGap.afterLine, 0, { gap: outputGap.skippedLines });
}

export const isDiffOutput = (detail) => gitKindOf(detail) === GIT_KIND.DIFF;
