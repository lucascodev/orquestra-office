import { agentKeyOf } from "../office/domain/agent-key.js";
import { agentReportOf } from "./agent-report.js";
import { PATH_LIMIT } from "../shared/text/field-limits.js";
import { clip } from "../shared/text/clip.js";
import { summarizeTool } from "../shared/claude/summarize-tool.js";
import { ENTRY_TEXT } from "../shared/terminal/entry-text-ids.js";
import { TOOL_RESULT } from "../shared/terminal/tool-results.js";
import { MESSAGE_TOOLS, PLAN_TOOL, QUESTION_TOOL, SHELL_TOOLS } from "../shared/claude/tool-names.js";
import { TOOL_SUMMARY } from "../shared/claude/tool-summary-ids.js";
import { questionsOf } from "./hook-questions.js";
import { planFieldsOf } from "./plan-entry-fields.js";
import { answersOf } from "./question-answers.js";
import { redactSecrets } from "../work/domain/values/redact-secrets.js";
import { claudeSessionIdOf } from "./claude-session-id.js";
import { exitCodeOf, isShellCallOk, shellOutputOf } from "./work/shell-call.js";

const TEXT_LIMIT = 4_000;
const TOOL_NAME_LIMIT = 60;
const TOOL_USE_ID_LIMIT = 100;
// A command's output keeps its start, where a diff or a listing begins, and its end, where a command says how it went.
const OUTPUT_HEAD_LINES = 12;
const OUTPUT_TAIL_LINES = 12;
const OUTPUT_PART_CHAR_LIMIT = 1_500;
const BACKGROUND_NOTICE = "<task-notification>";

const toolUseIdOf = (payload) => (typeof payload.tool_use_id === "string" ? payload.tool_use_id.slice(0, TOOL_USE_ID_LIMIT) : null);

function rootOf(payload) {
  const root = payload.office?.repoRoot ?? payload.cwd;
  return typeof root === "string" ? root.slice(0, PATH_LIMIT) : "";
}

const headOf = (text) => (text.length > OUTPUT_PART_CHAR_LIMIT ? `${text.slice(0, OUTPUT_PART_CHAR_LIMIT)}…` : text);
const tailOf = (text) => (text.length > OUTPUT_PART_CHAR_LIMIT ? `…${text.slice(-OUTPUT_PART_CHAR_LIMIT)}` : text);

/**
 * The start and the end of a command's output, with how many lines between them were left out and where, so the page can
 * say so in place. The output may quote a credential the command used, so it is masked.
 */
function outputFieldsOf(text) {
  const lines = String(text ?? "").trimEnd().split("\n");
  if (lines.length <= OUTPUT_HEAD_LINES + OUTPUT_TAIL_LINES) return { output: redactSecrets(tailOf(lines.join("\n"))) };
  const head = headOf(lines.slice(0, OUTPUT_HEAD_LINES).join("\n"));
  const tail = tailOf(lines.slice(-OUTPUT_TAIL_LINES).join("\n"));
  return {
    output: redactSecrets(`${head}\n${tail}`),
    outputGap: { afterLine: head.split("\n").length, skippedLines: lines.length - OUTPUT_HEAD_LINES - OUTPUT_TAIL_LINES },
  };
}

const AGENT_ID = /^[\w-]{1,64}$/;

// Another agent of the same session, by the id Claude Code gives it.
function colleagueKeyOf(payload, agentId) {
  return typeof agentId === "string" && AGENT_ID.test(agentId) ? agentKeyOf({ source: "claude", sessionId: claudeSessionIdOf(payload), agentId }) : null;
}

// Claude Code also reports finished background tasks and subagent reports through UserPromptSubmit; the user typed neither.
function promptEntry(payload) {
  const prompt = payload.prompt;
  if (String(prompt ?? "").startsWith(BACKGROUND_NOTICE)) return { kind: "note", textId: ENTRY_TEXT.BACKGROUND_TASK_FINISHED };
  const report = agentReportOf(prompt);
  if (report) return { kind: "report", text: report.text, fromAgentKey: colleagueKeyOf(payload, report.agentId) };
  return { kind: "prompt", text: clip(prompt, TEXT_LIMIT) };
}

// A question reads as its questions and options, as the editor shows it, not as the raw input; one too long to keep
// falls back to that input.
function questionFieldsOf(toolInput) {
  const questions = questionsOf(toolInput);
  return questions.length ? { summaryId: TOOL_SUMMARY.ASK_QUESTION, detail: "", questions } : {};
}

function toolEntry(payload) {
  const { toolName, summaryId, subject, detail } = summarizeTool(payload.tool_name, payload.tool_input, rootOf(payload));
  const entry = { kind: "tool", toolName, summaryId, subject, detail, toolUseId: toolUseIdOf(payload) };
  if (payload.tool_name === QUESTION_TOOL) return { ...entry, ...questionFieldsOf(payload.tool_input) };
  if (payload.tool_name === PLAN_TOOL) return { ...entry, ...planFieldsOf(payload.tool_input) };
  // A command left running in the background ends at once, with no output of its own yet.
  if (SHELL_TOOLS.has(payload.tool_name) && payload.tool_input?.run_in_background === true) return { ...entry, isBackground: true };
  const toAgentKey = MESSAGE_TOOLS.has(payload.tool_name) ? colleagueKeyOf(payload, payload.tool_input?.to) : null;
  return toAgentKey ? { ...entry, toAgentKey } : entry;
}

function entryOf(payload) {
  switch (payload.hook_event_name) {
    case "UserPromptSubmit":
      return promptEntry(payload);
    case "PreToolUse":
      return toolEntry(payload);
    case "PostToolUseFailure": {
      const toolName = payload.tool_name == null ? null : clip(String(payload.tool_name), TOOL_NAME_LIMIT);
      return { kind: "error", textId: ENTRY_TEXT.TOOL_FAILED, subject: toolName, detail: clip(payload.error, TEXT_LIMIT) };
    }
    case "Stop":
    case "SubagentStop":
      return payload.last_assistant_message ? { kind: "reply", text: clip(payload.last_assistant_message, TEXT_LIMIT) } : null;
    case "StopFailure":
      return { kind: "error", textId: ENTRY_TEXT.API_ERROR, detail: clip(payload.error, TEXT_LIMIT) };
    default:
      return null;
  }
}

function answeredQuestion(toolResponse) {
  const answers = answersOf(toolResponse);
  return answers ? { result: TOOL_RESULT.OK, answers } : { result: TOOL_RESULT.OK };
}

function finishedTool(payload) {
  if (payload.tool_name === QUESTION_TOOL) return answeredQuestion(payload.tool_response);
  if (!SHELL_TOOLS.has(payload.tool_name)) return { result: TOOL_RESULT.OK };
  const response = payload.tool_response;
  const exitCode = exitCodeOf(response);
  const fields = { result: isShellCallOk(response) ? TOOL_RESULT.OK : TOOL_RESULT.FAILED, ...outputFieldsOf(shellOutputOf(response)) };
  return exitCode === null ? fields : { ...fields, exitCode };
}

// How a tool call ended, to be written into the entry made when it started.
function outcomeOf(payload) {
  const toolUseId = toolUseIdOf(payload);
  if (!toolUseId) return null;
  if (payload.hook_event_name === "PostToolUse") return { toolUseId, fields: finishedTool(payload) };
  if (payload.hook_event_name === "PostToolUseFailure") return { toolUseId, fields: { result: TOOL_RESULT.FAILED, ...outputFieldsOf(payload.error) } };
  return null;
}

const isEmpty = (entry) => (entry.kind === "tool" ? !entry.toolName : !entry.textId && !entry.text);

function claudeAgentKey(payload) {
  return agentKeyOf({ source: "claude", sessionId: claudeSessionIdOf(payload), agentId: payload.agent_id ? String(payload.agent_id) : null });
}

export function claudeHistoryEntry(payload, now = Date.now()) {
  if (!payload || typeof payload !== "object" || !payload.session_id) return null;
  const made = entryOf(payload);
  const entry = made && !isEmpty(made) ? { at: now, detail: "", ...made } : null;
  const outcome = outcomeOf(payload);
  if (!entry && !outcome) return null;
  return { agentKey: claudeAgentKey(payload), entry, outcome };
}
