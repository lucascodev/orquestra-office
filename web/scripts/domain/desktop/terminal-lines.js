import { logEntryText } from "../office/agent-action-text.js";
import { linesOf } from "../terminal/line-preview.js";
import { outputLinesOf } from "../terminal/output-lines.js";
import { programOf, shellCommandOf } from "../terminal/shell-steps.js";
import { terminalEntryText } from "../terminal/terminal-entry-text.js";
import { describeToolEntry, toolLabelOf } from "../terminal/terminal-format.js";

export const LINE = Object.freeze({ COMMAND: "command", OUTPUT: "output", GOOD: "good", BAD: "bad", FAILURE: "failure", TOOL: "tool", ASKED: "asked", REPLY: "reply" });

const LINES_KEPT = 14;
const ENTRIES_READ = 12;
const OUTPUT_LINES = 5;
const REPLY_LINES = 3;
const SHELL_KIND = "shell";
const FAILED = "failed";
const OUTPUT_TONES = { good: LINE.GOOD, add: LINE.GOOD, bad: LINE.BAD, del: LINE.BAD };
const JOINED_WITH = { "\n": "; ", ";": "; " };
const SPACES = /\s+/g;
const RUNNING_ACTIONS = new Set(["running", "running-tests"]);
const COLOR_CODES = /\u001b\[[0-9;?]*[A-Za-z]/g;
const TAB = /\t/g;
const HEADING = /^#{1,6}\s+/;
const EMPHASIS = /\*\*|__|`/g;

const line = (tone, text) => ({ tone, text: text.replace(COLOR_CODES, "").replace(TAB, "  ").trimEnd() });
const plain = (text) => text.replace(HEADING, "").replace(EMPHASIS, "");
const filled = (lines) => lines.filter(({ text }) => text.trim() !== "");
const firstLineOf = (text) => linesOf(String(text ?? "").trim())[0] ?? "";

// The command from its first program on: a move to a folder or a variable set before it says nothing of what the agent is doing.
function commandText(command) {
  const { steps } = shellCommandOf(command);
  const from = Math.max(0, steps.findIndex((step) => programOf(step)));
  return steps.slice(from).map(({ text, joiner }, index, { length }) => {
    const joint = index === length - 1 ? "" : JOINED_WITH[joiner] ?? ` ${joiner} `;
    return `${text.replace(SPACES, " ")}${joint}`;
  }).join("");
}

function commandLines(entry, summary) {
  const output = outputLinesOf(entry).filter(({ text }) => text).map(({ text, tone }) => line(OUTPUT_TONES[tone] ?? LINE.OUTPUT, text));
  const end = entry.result === FAILED ? [line(LINE.BAD, `[exit ${entry.exitCode ?? 1}]`)] : [];
  return [line(LINE.COMMAND, commandText(entry.detail) || summary), ...filled(output).slice(-OUTPUT_LINES), ...end];
}

function toolLines(entry) {
  const { kind, summary } = describeToolEntry(entry);
  if (kind === SHELL_KIND) return commandLines(entry, summary);
  // A search or a page says nothing in its summary: what was looked for is in the detail.
  const what = kind === "web" ? `${summary}: ${firstLineOf(entry.detail)}` : summary;
  return [line(entry.result === FAILED ? LINE.FAILURE : LINE.TOOL, `${toolLabelOf(entry.toolName)} ${what}`)];
}

function linesOfEntry(entry) {
  if (entry.kind === "tool") return toolLines(entry);
  const text = terminalEntryText(entry);
  if (entry.kind === "prompt" || entry.kind === "message") return [line(LINE.ASKED, firstLineOf(text))];
  if (entry.kind === "error") return [line(LINE.FAILURE, firstLineOf(text)), line(LINE.FAILURE, firstLineOf(entry.detail))];
  if (entry.kind === "reply") return filled(linesOf(text).map((part) => line(LINE.REPLY, plain(part)))).slice(0, REPLY_LINES);
  return [line(LINE.TOOL, plain(firstLineOf(text)))];
}

const lineOfLog = (entry) => line(RUNNING_ACTIONS.has(entry.actionId) ? LINE.COMMAND : LINE.TOOL, logEntryText(entry));

/** What the terminal of an agent shows: the end of its history when it was read, and until then what the office saw it do. */
export function terminalLines({ entries, log }) {
  const lines = entries ? entries.slice(-ENTRIES_READ).flatMap(linesOfEntry) : (log ?? []).map(lineOfLog);
  return filled(lines).slice(-LINES_KEPT);
}
