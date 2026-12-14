import { projectPathOf } from "../path/project-path.js";
import { clip } from "../text/clip.js";
import { TOOL_SUMMARY } from "./tool-summary-ids.js";
import { mcpDetailOf, mcpSubjectOf } from "./mcp-tool-summary.js";
import { DELEGATE_TOOLS, EDIT_TOOLS, LOAD_TOOLS_TOOL, MCP_PREFIX, MESSAGE_TOOLS, SHELL_TOOLS, STOP_TASK_TOOLS, TASK_OUTPUT_TOOLS, WRITE_TOOLS } from "./tool-names.js";

const DETAIL_LIMIT = 2_000;
// A written file, a message to another agent and a delegated task read as documents in the history, so more of them is
// kept than of a command or a diff.
const WRITTEN_DETAIL_LIMIT = 8_000;
const SUBJECT_LIMIT = 160;
const TOOL_NAME_LIMIT = 60;

const NO_ROOT = null;

// With the project root known, a path shows from the project down and a path outside it only by its name.
function pathOf(path, root) {
  const written = String(path ?? "");
  return root === NO_ROOT || !written ? written : projectPathOf(written, root);
}

const fileOf = (input, root) => pathOf(input?.file_path ?? input?.notebook_path ?? input?.path, root);
const searchedIn = (input, root) => (input?.path ? pathOf(input.path, root) : "");

const markLines = (text, mark) => String(text ?? "").split("\n").map((line) => `${mark} ${line}`).join("\n");
const diffOf = ({ old_string: before, new_string: after }) => `${markLines(before, "-")}\n${markLines(after, "+")}`;

function editDiff(input) {
  const edits = Array.isArray(input?.edits) ? input.edits : [input];
  return edits.filter((edit) => edit?.old_string !== undefined).map(diffOf).join("\n");
}

// The task's description says more than the agent type, which is often just general-purpose.
const delegateOf = (input) => [input?.description, input?.subagent_type].find((text) => typeof text === "string" && text) ?? null;

const described = (summaryId, subject, detail) => ({ summaryId, subject, detail });

const SELECT_PREFIX = "select:";
const MCP_NAME = /^mcp__[^_]+(?:_[^_]+)*?__/;

// "select:A,mcp__chrome__navigate" loads tools by name; anything else searches for them by words.
function loadedToolsOf(query) {
  const text = String(query ?? "");
  if (!text.startsWith(SELECT_PREFIX)) return text || null;
  return text.slice(SELECT_PREFIX.length).split(",").map((name) => name.trim().replace(MCP_NAME, "")).filter(Boolean).join(", ") || null;
}

const taskIdOf = (input) => [input?.task_id, input?.shell_id, input?.bash_id].find((id) => typeof id === "string" && id) ?? null;

function describe(name, input, root) {
  if (SHELL_TOOLS.has(name)) return described(TOOL_SUMMARY.RUN_COMMAND, input?.description ? String(input.description) : null, input?.command);
  if (WRITE_TOOLS.has(name)) return described(TOOL_SUMMARY.WRITE_FILE, fileOf(input, root), input?.content ?? input?.new_source);
  if (EDIT_TOOLS.has(name)) return described(TOOL_SUMMARY.EDIT_FILE, fileOf(input, root), editDiff(input));
  if (name === "Read") return described(TOOL_SUMMARY.READ_FILE, fileOf(input, root), "");
  if (name === "Grep" && input?.pattern) return described(TOOL_SUMMARY.SEARCH_CODE, String(input.pattern), searchedIn(input, root));
  if (name === "Glob" && input?.pattern) return described(TOOL_SUMMARY.FIND_FILES, String(input.pattern), searchedIn(input, root));
  if (name === "WebFetch") return described(TOOL_SUMMARY.OPEN_PAGE, null, input?.url);
  if (name === "WebSearch") return described(TOOL_SUMMARY.SEARCH_WEB, null, input?.query);
  if (MESSAGE_TOOLS.has(name)) return described(TOOL_SUMMARY.SEND_MESSAGE, input?.summary ? String(input.summary) : null, input?.message);
  if (DELEGATE_TOOLS.has(name)) return described(TOOL_SUMMARY.DELEGATE, delegateOf(input), input?.prompt ?? input?.description);
  if (name.startsWith(MCP_PREFIX)) return described(TOOL_SUMMARY.MCP_ACTION, mcpSubjectOf(input, name), mcpDetailOf(input));
  if (name === LOAD_TOOLS_TOOL) return described(TOOL_SUMMARY.LOAD_TOOLS, loadedToolsOf(input?.query), "");
  if (STOP_TASK_TOOLS.has(name)) return described(TOOL_SUMMARY.STOP_TASK, taskIdOf(input), "");
  if (TASK_OUTPUT_TOOLS.has(name)) return described(TOOL_SUMMARY.READ_TASK_OUTPUT, taskIdOf(input), "");
  return described(null, null, JSON.stringify(input ?? {}, null, 2));
}

export function summarizeTool(toolName, toolInput, root = NO_ROOT) {
  const name = String(toolName ?? "");
  const { summaryId, subject, detail } = describe(name, toolInput, root);
  return {
    toolName: clip(name, TOOL_NAME_LIMIT),
    summaryId,
    subject: subject === null ? null : clip(subject, SUBJECT_LIMIT),
    detail: clip(detail, WRITE_TOOLS.has(name) || MESSAGE_TOOLS.has(name) || DELEGATE_TOOLS.has(name) ? WRITTEN_DETAIL_LIMIT : DETAIL_LIMIT),
  };
}
