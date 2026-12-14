import { agentKeyOf } from "../office/domain/agent-key.js";
import { redactSecrets } from "../work/domain/values/redact-secrets.js";
import { clip } from "../shared/text/clip.js";
import { claudeSessionIdOf } from "./claude-session-id.js";

// Where Claude Code keeps its sessions, under the user's home: the collector reads only below it.
const PROJECTS_MARKER = "/.claude/projects/";
const SAFE_SEGMENT = /^[\w@-][\w.@-]{0,200}$/;
const TRANSCRIPT_EXTENSION = ".jsonl";
const SEGMENT_LIMIT = 6;
const AGENT_ID = /^[\w-]{1,64}$/;
const TEXT_LIMIT = 4_000;
const NARRATION = "narration";

function relativeTranscriptOf(path) {
  if (typeof path !== "string") return null;
  const normalized = path.replace(/\\/g, "/");
  const marker = normalized.toLowerCase().lastIndexOf(PROJECTS_MARKER);
  if (marker === -1) return null;
  const segments = normalized.slice(marker + PROJECTS_MARKER.length).split("/");
  const isSafe = segments.length <= SEGMENT_LIMIT && segments.every((segment) => SAFE_SEGMENT.test(segment) && segment !== "." && segment !== "..");
  return isSafe && normalized.endsWith(TRANSCRIPT_EXTENSION) ? segments : null;
}

/**
 * The transcript of the agent a hook speaks for, relative to Claude Code's projects folder, or null when the hook names
 * none or names one outside it. A subagent writes to <session>/subagents/agent-<id>.jsonl next to its session's file.
 */
export function claudeTranscriptPathOf(payload) {
  const segments = relativeTranscriptOf(payload?.transcript_path);
  if (!segments) return null;
  const agentId = payload.agent_id ? String(payload.agent_id) : null;
  if (!agentId) return segments.join("/");
  if (!AGENT_ID.test(agentId)) return null;
  const session = segments.at(-1).slice(0, -TRANSCRIPT_EXTENSION.length);
  return [...segments.slice(0, -1), session, "subagents", `agent-${agentId}${TRANSCRIPT_EXTENSION}`].join("/");
}

export function claudeTranscriptAgentKeyOf(payload) {
  return agentKeyOf({ source: "claude", sessionId: claudeSessionIdOf(payload), agentId: payload?.agent_id ? String(payload.agent_id) : null });
}

function parsedOrNull(line) {
  try {
    return JSON.parse(line);
  } catch {
    // A line cut by a write still in progress, or not JSON at all, says nothing the history needs.
    return null;
  }
}

function narrationOf(record, now) {
  if (record?.type !== "assistant" || !Array.isArray(record.message?.content)) return [];
  const at = Date.parse(record.timestamp);
  return record.message.content
    .filter((block) => block?.type === "text" && typeof block.text === "string" && block.text.trim())
    .map((block) => ({ at: Number.isFinite(at) ? at : now, kind: NARRATION, text: clip(redactSecrets(block.text.trim()), TEXT_LIMIT), detail: "" }));
}

// What the agent wrote to the user between its tools, from new lines of its transcript; secrets in it are masked.
export function claudeNarrationOf(lines, now = Date.now()) {
  return lines.flatMap((line) => narrationOf(parsedOrNull(line), now));
}
