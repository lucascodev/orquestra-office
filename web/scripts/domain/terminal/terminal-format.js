import { CODE_LANGUAGES, TOOL_KINDS } from "../../data/terminal-tools.js";
import { ownValueOf } from "../shared/own-value.js";
import { mcpToolOf } from "./mcp-tool.js";
import { toolSummaryText } from "./tool-summary-text.js";

const TOOL_TEXT = /^([\w.-]+)(?::\s*(.*))?$/s;
const WRITE_SUMMARY = /^Escrever\s+(.+)$/;
const DIFF_MARKS = { "- ": "del", "+ ": "add" };
const DETAIL_FORMAT_BY_KIND = { edit: "diff", shell: "command", write: "code", message: "document", delegate: "document", approval: "document" };
const DOCUMENT_KINDS = new Set(["message", "delegate", "approval"]);
const DOCUMENT_LANGUAGE = "markdown";
const DOCUMENT_FORMAT = "document";
// The collector cuts long texts with an ellipsis; anything this long that ends in one is only the start of the file.
const CLIPPED_MIN_LENGTH = 2_000;
const CLIP_MARK = "…";
const MCP_PREFIX = "mcp__";
const MCP_KIND = "mcp";
const WRITE_FILE_SUMMARY = "write-file";

export function languageOfFile(path) {
  const name = String(path ?? "").split(/[\\/]/).pop().toLowerCase();
  if (name === "dockerfile") return CODE_LANGUAGES.dockerfile;
  const extension = name.includes(".") ? name.split(".").pop() : "";
  return ownValueOf(CODE_LANGUAGES, extension) ?? null;
}

const RAW_INPUT = /^\s*[{[]/;
const APPROVAL_KIND = "approval";

// A plan kept before the collector sent it as text is still the raw input, cut, and reads best as that.
function kindOf(toolName, detail) {
  if (toolName.startsWith(MCP_PREFIX)) return MCP_KIND;
  const kind = ownValueOf(TOOL_KINDS, toolName) ?? "other";
  return kind === APPROVAL_KIND && RAW_INPUT.test(detail) ? "other" : kind;
}

function languageOf(kind, writtenFile, detail) {
  if (kind === "shell") return "bash";
  if (DOCUMENT_KINDS.has(kind)) return DOCUMENT_LANGUAGE;
  if (kind === "write") return languageOfFile(writtenFile);
  if ((kind === "other" || kind === MCP_KIND) && RAW_INPUT.test(detail)) return "json";
  return null;
}

function toolOfFields(entry) {
  const writtenFile = entry.summaryId === WRITE_FILE_SUMMARY ? entry.subject : null;
  return { toolName: entry.toolName, summary: toolSummaryText(entry), writtenFile };
}

function toolOfText(text) {
  const [, toolName = String(text ?? ""), summary = ""] = TOOL_TEXT.exec(String(text ?? "")) ?? [];
  return { toolName, summary, writtenFile: WRITE_SUMMARY.exec(summary)?.[1] };
}

export function describeToolEntry(entry) {
  const { toolName, summary, writtenFile } = typeof entry.toolName === "string" ? toolOfFields(entry) : toolOfText(entry.text);
  const detail = entry.detail ?? "";
  const kind = kindOf(toolName, detail);
  const language = languageOf(kind, writtenFile, detail);
  const isDocument = kind === "write" && language === DOCUMENT_LANGUAGE;
  const format = isDocument ? DOCUMENT_FORMAT : DETAIL_FORMAT_BY_KIND[kind] ?? (language ? "code" : "text");
  return { toolName, summary, kind, format, language };
}

// A tool from an MCP server goes by the server's name, such as Chrome; what it did is in its summary.
export const toolLabelOf = (toolName) => mcpToolOf(toolName)?.server ?? toolName;

export const isClippedDetail = (detail) => typeof detail === "string" && detail.length > CLIPPED_MIN_LENGTH && detail.endsWith(CLIP_MARK);

export function diffLines(detail) {
  return String(detail ?? "").split("\n").map((line) => {
    const mark = line.slice(0, 2);
    const kind = DIFF_MARKS[mark];
    return kind ? { kind, text: line.slice(2) } : { kind: "same", text: line };
  });
}
