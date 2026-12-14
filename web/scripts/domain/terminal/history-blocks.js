import { BLOCK, TOOL_STATE } from "./history-block-kinds.js";
import { describeToolEntry } from "./terminal-format.js";

const GROUPED_KIND = "read";
const GROUP_MIN_SIZE = 2;
const TURN_ENDS = new Set(["reply", "prompt", "message", "report"]);
const RESULT_STATES = { ok: TOOL_STATE.OK, failed: TOOL_STATE.FAILED };

// A tool whose result never came is still running only while its turn goes on; entries from before the results were
// recorded, and live entries, carry no id to match one and say nothing about how they ended.
function toolStateOf(entry, isTurnOver) {
  const known = entry.result ? RESULT_STATES[entry.result] : undefined;
  if (known) return known;
  return entry.toolUseId && !isTurnOver ? TOOL_STATE.RUNNING : TOOL_STATE.UNKNOWN;
}

function withStates(entries) {
  let isTurnOver = false;
  const states = new Array(entries.length);
  for (let index = entries.length - 1; index >= 0; index -= 1) {
    const entry = entries[index];
    states[index] = entry.kind === "tool" ? toolStateOf(entry, isTurnOver) : null;
    if (TURN_ENDS.has(entry.kind)) isTurnOver = true;
  }
  return entries.map((entry, index) => ({ entry, state: states[index] }));
}

const isGroupable = ({ entry, state }) => entry.kind === "tool" && state !== TOOL_STATE.FAILED && describeToolEntry(entry).kind === GROUPED_KIND;

function runAsBlocks(run) {
  if (run.length >= GROUP_MIN_SIZE) return [{ type: BLOCK.GROUP, items: run }];
  return run.map((item) => ({ type: BLOCK.ENTRY, ...item }));
}

// Reads and searches in a row become one block, so the commands and edits between them stand out.
export function historyBlocks(entries) {
  const blocks = [];
  let run = [];
  for (const item of withStates(entries)) {
    if (isGroupable(item)) {
      run.push(item);
      continue;
    }
    blocks.push(...runAsBlocks(run), { type: BLOCK.ENTRY, ...item });
    run = [];
  }
  return [...blocks, ...runAsBlocks(run)];
}

// How many of each read tool a group holds, in the order they first appear.
export function readCountsOf(items) {
  const counts = new Map();
  for (const { entry } of items) counts.set(entry.toolName ?? "", (counts.get(entry.toolName ?? "") ?? 0) + 1);
  return [...counts].map(([toolName, count]) => ({ toolName, count }));
}
