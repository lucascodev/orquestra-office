import { redactSecrets } from "../work/domain/values/redact-secrets.js";
import { clip } from "../shared/text/clip.js";
import { claudeHistoryEntry } from "./claude-history-entry.js";

const TEXT_LIMIT = 4_000;
const ENTRY_LIMIT = 200;
// Lines Claude Code writes as the user but no person typed: its own reminders, command echoes and caveats.
const SYSTEM_TEXT = /^\s*<|^\s*Caveat:|^\s*\[Request interrupted/;
const NARRATION = "narration";
const REPLY = "reply";

const parsedOrNull = (line) => {
  try {
    return JSON.parse(line);
  } catch {
    // A line cut where the read began, or one still being written, says nothing the history needs.
    return null;
  }
};

const timeOf = (record, fallback) => {
  const at = Date.parse(record?.timestamp);
  return Number.isFinite(at) ? at : fallback;
};

const blocksOf = (record) => (Array.isArray(record.message?.content) ? record.message.content : []);
const textOfContent = (content) => (typeof content === "string" ? content : Array.isArray(content) ? content.filter((block) => block?.type === "text").map((block) => block.text).join("\n") : "");

function typedPromptOf(record) {
  if (record.isMeta) return null;
  const content = record.message?.content;
  if (Array.isArray(content) && content.some((block) => block?.type === "tool_result")) return null;
  const text = textOfContent(content).trim();
  return text && !SYSTEM_TEXT.test(text) ? text : null;
}

/**
 * The history of an agent read again from its transcript, for when the office lost it, such as after a restart: what you
 * typed, what the agent wrote, each tool with how it ended, through the same steps the hooks take, so it reads the same.
 * The agent's last words before your next message are its reply. Images stay in the transcript.
 */
export function claudeTranscriptHistory(lines, now = Date.now()) {
  const entries = [];
  const calls = new Map();
  const toolIndex = new Map();

  const endTurn = () => {
    const last = entries.at(-1);
    if (last?.kind === NARRATION) entries[entries.length - 1] = { ...last, kind: REPLY };
  };
  const payloadOf = (record, fields) => ({ session_id: String(record.sessionId ?? "transcript"), cwd: record.cwd, ...fields });

  for (const record of lines.map(parsedOrNull)) {
    if (!record || (record.type !== "user" && record.type !== "assistant")) continue;
    const at = timeOf(record, now);
    if (record.type === "assistant") {
      for (const block of blocksOf(record)) {
        if (block?.type === "text" && typeof block.text === "string" && block.text.trim()) {
          entries.push({ at, kind: NARRATION, text: clip(redactSecrets(block.text.trim()), TEXT_LIMIT), detail: "" });
        }
        if (block?.type !== "tool_use" || typeof block.id !== "string") continue;
        calls.set(block.id, { name: block.name, input: block.input });
        const made = claudeHistoryEntry(payloadOf(record, { hook_event_name: "PreToolUse", tool_name: block.name, tool_input: block.input, tool_use_id: block.id }), at);
        if (!made?.entry) continue;
        toolIndex.set(block.id, entries.length);
        entries.push(made.entry);
      }
      continue;
    }
    const prompt = typedPromptOf(record);
    if (prompt) {
      endTurn();
      const made = claudeHistoryEntry(payloadOf(record, { hook_event_name: "UserPromptSubmit", prompt }), at);
      if (made?.entry) entries.push(made.entry);
      continue;
    }
    for (const block of blocksOf(record)) {
      if (block?.type !== "tool_result" || !toolIndex.has(block.tool_use_id)) continue;
      const call = calls.get(block.tool_use_id);
      const failed = block.is_error === true;
      const made = claudeHistoryEntry(payloadOf(record, {
        hook_event_name: failed ? "PostToolUseFailure" : "PostToolUse", tool_name: call.name, tool_input: call.input, tool_use_id: block.tool_use_id,
        tool_response: record.toolUseResult ?? textOfContent(block.content), error: textOfContent(block.content),
      }), at);
      if (!made?.outcome) continue;
      const index = toolIndex.get(block.tool_use_id);
      entries[index] = { ...entries[index], ...made.outcome.fields };
    }
  }
  endTurn();
  return entries.slice(-ENTRY_LIMIT);
}
