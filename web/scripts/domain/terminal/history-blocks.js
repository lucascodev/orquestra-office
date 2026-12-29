import { BLOCK, TOOL_STATE } from "./history-block-kinds.js";
import { mcpToolOf } from "./mcp-tool.js";
import { describeToolEntry } from "./terminal-format.js";

const READ_KIND = "read";
const MCP_KIND = "mcp";
const GROUP_MIN_SIZE = 2;
const TURN_ENDS = new Set(["reply", "prompt", "message", "report"]);
const RESULT_STATES = { ok: TOOL_STATE.OK, failed: TOOL_STATE.FAILED };

export const GROUP_KIND = Object.freeze({ READS: "reads", MCP: "mcp" });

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

// Reads and searches in a row group together, and so do calls to one MCP server, such as a browser's clicks and prints; a
// failed call stays on its own, in sight.
function groupKeyOf({ entry, state }) {
  if (entry.kind !== "tool" || state === TOOL_STATE.FAILED) return null;
  const { kind } = describeToolEntry(entry);
  if (kind === READ_KIND) return GROUP_KIND.READS;
  return kind === MCP_KIND ? `${GROUP_KIND.MCP}:${mcpToolOf(entry.toolName).serverId}` : null;
}

function runAsBlocks(run, key) {
  if (run.length >= GROUP_MIN_SIZE) return [{ type: BLOCK.GROUP, groupKind: key.split(":")[0], items: run }];
  return run.map((item) => ({ type: BLOCK.ENTRY, ...item }));
}

export function historyBlocks(entries) {
  const blocks = [];
  let run = [];
  let runKey = null;
  for (const item of withStates(entries)) {
    const key = groupKeyOf(item);
    if (key !== null && key === runKey) {
      run.push(item);
      continue;
    }
    blocks.push(...runAsBlocks(run, runKey ?? ""));
    run = key === null ? [] : [item];
    runKey = key;
    if (key === null) blocks.push({ type: BLOCK.ENTRY, ...item });
  }
  return [...blocks, ...runAsBlocks(run, runKey ?? "")];
}

// How many of each read tool a group holds, in the order they first appear.
export function readCountsOf(items) {
  const counts = new Map();
  for (const { entry } of items) counts.set(entry.toolName ?? "", (counts.get(entry.toolName ?? "") ?? 0) + 1);
  return [...counts].map(([toolName, count]) => ({ toolName, count }));
}
