import { projectKeyOf } from "../office/domain/project-key.js";
import { EDIT_TOOLS, WRITE_TOOLS } from "../shared/claude/tool-names.js";
import { projectPathOf } from "../shared/path/project-path.js";
import { clip } from "../shared/text/clip.js";
import { PATH_LIMIT } from "../shared/text/field-limits.js";
import { redactDiffLines } from "../work/domain/values/redact-diff-lines.js";
import { claudeTranscriptAgentKeyOf } from "./claude-transcript.js";
import { transcriptBlocksOf, transcriptRecordOf, transcriptTimeOf } from "./transcript-record.js";

const CHANGE_LINE_LIMIT = 400;
const LINE_LENGTH_LIMIT = 400;
const TOOL_USE_ID_LIMIT = 100;
const CREATED = "create";
const CREATED_SENTENCE = /^File created successfully/;
const ADDED = "+";
const REMOVED = "-";
const NO_LINE_NUMBERS = Object.freeze({ oldStart: null, newStart: null });
const TOP_OF_A_NEW_FILE = Object.freeze({ oldStart: 0, newStart: 1 });

const isObject = (value) => value !== null && typeof value === "object";
const changesFiles = (toolName) => EDIT_TOOLS.has(toolName) || WRITE_TOOLS.has(toolName);
const lineNumberOrNull = (value) => (Number.isSafeInteger(value) && value >= 0 ? value : null);

function markedLines(marker, text) {
  if (typeof text !== "string" || text === "") return [];
  return text.replace(/\r?\n$/, "").split(/\r?\n/).map((line) => `${marker}${line}`);
}

function hunksOfPatch(patch) {
  return patch.filter((hunk) => Array.isArray(hunk?.lines)).map((hunk) => ({
    oldStart: lineNumberOrNull(hunk.oldStart), newStart: lineNumberOrNull(hunk.newStart), lines: hunk.lines.filter((line) => typeof line === "string"),
  }));
}

// Without the patch only the text that went out and the text that came in are known, not where they are in the file. A file
// written whole over another one does not even say what left, so it brings no lines.
function hunksOfInput(input) {
  const edits = Array.isArray(input.edits) ? input.edits.filter(isObject) : [input];
  return edits.map((edit) => ({
    ...NO_LINE_NUMBERS, lines: [...markedLines(REMOVED, edit.old_string), ...markedLines(ADDED, edit.new_string ?? edit.new_source)],
  }));
}

function hunksOf(input, response, isNew) {
  const patch = Array.isArray(response.structuredPatch) ? hunksOfPatch(response.structuredPatch) : null;
  if (patch?.length) return patch;
  if (isNew) return [{ ...TOP_OF_A_NEW_FILE, lines: markedLines(ADDED, response.content ?? input.content) }];
  return patch ?? hunksOfInput(input);
}

const countOf = (hunks, marker) => hunks.reduce((total, { lines }) => total + lines.filter((line) => line.startsWith(marker)).length, 0);

function shownHunks(hunks) {
  let room = CHANGE_LINE_LIMIT;
  return hunks.map((hunk) => {
    const lines = redactDiffLines(hunk.lines, room).map((line) => clip(line, LINE_LENGTH_LIMIT));
    room -= lines.length;
    return { ...hunk, lines };
  }).filter(({ lines }) => lines.length > 0);
}

/**
 * What a finished edit changed in its file, from the patch Claude Code hands over with the result, or null when the hook
 * tells of no edit. The office never opens the file: a change made by a command in the terminal is not seen here.
 */
export function claudeFileChangeOf(payload, { now = Date.now(), root = null } = {}) {
  if (!isObject(payload) || payload.hook_event_name !== "PostToolUse" || !changesFiles(payload.tool_name)) return null;
  const input = isObject(payload.tool_input) ? payload.tool_input : {};
  const response = isObject(payload.tool_response) ? payload.tool_response : {};
  const filePath = response.filePath ?? input.file_path ?? input.notebook_path;
  if (typeof filePath !== "string" || !filePath || filePath.length > PATH_LIMIT) return null;

  const isNew = response.type === CREATED;
  const hunks = hunksOf(input, response, isNew);
  const lineCount = hunks.reduce((total, { lines }) => total + lines.length, 0);
  const isPatchMissing = !Array.isArray(response.structuredPatch);
  if (lineCount === 0 && !isNew && !isPatchMissing) return null;
  return {
    agentKey: claudeTranscriptAgentKeyOf(payload),
    change: {
      id: typeof payload.tool_use_id === "string" ? payload.tool_use_id.slice(0, TOOL_USE_ID_LIMIT) : null,
      at: now, fileKey: projectKeyOf(filePath), path: projectPathOf(filePath, root ?? payload.cwd), isNew,
      added: countOf(hunks, ADDED), removed: countOf(hunks, REMOVED), isClipped: lineCount > CHANGE_LINE_LIMIT || (lineCount === 0 && !isNew), hunks: shownHunks(hunks),
    },
  };
}

// Some lines of a transcript keep only the sentence the agent got back, which still tells a new file from a rewritten one.
function resultOf(record, block) {
  if (isObject(record.toolUseResult)) return record.toolUseResult;
  const text = typeof block.content === "string" ? block.content : "";
  return CREATED_SENTENCE.test(text) ? { type: CREATED } : null;
}

/** The same changes read again from an agent's transcript, for when the office lost them, such as after a restart. */
export function claudeTranscriptChanges(lines, { now = Date.now(), root = null } = {}) {
  const calls = new Map();
  const changes = [];
  for (const record of lines.map(transcriptRecordOf)) {
    for (const block of transcriptBlocksOf(record)) {
      if (block?.type === "tool_use" && changesFiles(block.name)) calls.set(block.id, block);
      if (block?.type !== "tool_result" || block.is_error === true || !calls.has(block.tool_use_id)) continue;
      const call = calls.get(block.tool_use_id);
      const made = claudeFileChangeOf({
        session_id: record.sessionId, cwd: record.cwd, hook_event_name: "PostToolUse", tool_name: call.name, tool_input: call.input,
        tool_use_id: block.tool_use_id, tool_response: resultOf(record, block),
      }, { now: transcriptTimeOf(record, now), root });
      if (made) changes.push(made.change);
    }
  }
  return changes;
}
