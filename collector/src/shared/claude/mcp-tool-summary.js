import { clip } from "../text/clip.js";

const SUBJECT_LIMIT = 160;
// What an MCP tool was asked to do, in the words its input already has: the agent's own summary of a browser action first,
// then the address, the search, the text typed, the element or the file. Servers name these fields alike.
const SUBJECT_FIELDS = ["action_summary", "description", "url", "query", "text", "element", "selector", "filename", "title", "name", "path", "action"];
const BATCH_SEPARATOR = "; ";
// A script tool's text is the script itself, which says nothing at a glance: the page names the action instead.
const SCRIPT_TOOL = /javascript|evaluate|run_code|script/i;
const SCRIPT = "script";
const BULLET = "• ";

const textIn = (input, field) => (typeof input?.[field] === "string" && input[field].trim() ? input[field].trim() : null);
const firstTextOf = (input, toolName = "") => (SCRIPT_TOOL.test(toolName) ? null : SUBJECT_FIELDS.map((field) => textIn(input, field)).find(Boolean) ?? null);

// A batch of actions, as one browser call runs several, reads as the list of what each did.
const batchItemOf = (item) => {
  const name = typeof item?.name === "string" ? item.name : "";
  return SCRIPT_TOOL.test(name) ? SCRIPT : firstTextOf(item?.input, name) ?? (name || null);
};
const batchItemsOf = (input) => (Array.isArray(input?.actions) ? input.actions : []).map(batchItemOf).filter(Boolean);

export function mcpSubjectOf(input, toolName = "") {
  const batch = batchItemsOf(input);
  const subject = batch.length ? batch.join(BATCH_SEPARATOR) : firstTextOf(input, toolName);
  return subject === null ? null : clip(subject, SUBJECT_LIMIT);
}

// The input itself, which opens on a click; a batch shows its actions one per line instead of nested JSON.
export function mcpDetailOf(input) {
  const batch = batchItemsOf(input);
  return batch.length ? batch.map((item) => `${BULLET}${item}`).join("\n") : JSON.stringify(input ?? {}, null, 2);
}
