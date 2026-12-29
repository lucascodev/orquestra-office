import { clip } from "../shared/text/clip.js";

const TEXT_LIMIT = 8_000;
const OPENING = /<agent-message from="([\w-]{1,64})">/;
const CLOSING = "</agent-message>";
const REPORT_START = "The report follows:";
const FRAME_INDENT = /^ {2}/;
const TAG_LINE = /^\s*<[^>]+\/?>\s*$/;

function reportTextOf(inside) {
  const start = inside.indexOf(REPORT_START);
  if (start === -1) return inside.split("\n").filter((line) => !TAG_LINE.test(line)).join("\n").trim();
  // The harness indents every line of the report; the indent goes, and the frame before it stays out.
  return inside.slice(start + REPORT_START.length).split("\n").map((line) => line.replace(FRAME_INDENT, "")).join("\n").trim();
}

// Claude Code hands a subagent's final report back to its coordinator as a prompt wrapped in <agent-message>; the user
// never typed it. Returns the agent that sent it and the report alone, or null for anything else.
export function agentReportOf(prompt) {
  const text = String(prompt ?? "");
  const opening = OPENING.exec(text);
  if (!opening) return null;
  const end = text.indexOf(CLOSING, opening.index);
  const inside = text.slice(opening.index + opening[0].length, end === -1 ? text.length : end);
  return { agentId: opening[1], text: clip(reportTextOf(inside), TEXT_LIMIT) };
}
