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

const IMAGE_TYPES = new Set(["image/png", "image/jpeg", "image/gif", "image/webp"]);
// Base64 of about 6 MB of image; a bigger one stays in the transcript only.
const IMAGE_DATA_LIMIT = 8 * 1024 * 1024;
const IMAGES_PER_PROMPT = 6;

const isShownImage = (block) => block?.type === "image" && block.source?.type === "base64" && IMAGE_TYPES.has(block.source.media_type)
  && typeof block.source.data === "string" && block.source.data.length <= IMAGE_DATA_LIMIT;

// The images you sent with a message: the hook only says "[Image #1]", the transcript keeps the picture itself.
function promptImagesOf(record) {
  const content = record?.type === "user" ? record.message?.content : null;
  if (!Array.isArray(content)) return [];
  const images = content.filter(isShownImage).slice(0, IMAGES_PER_PROMPT).map((block) => ({ mediaType: block.source.media_type, data: block.source.data }));
  if (!images.length) return [];
  const text = content.filter((block) => block?.type === "text" && typeof block.text === "string").map((block) => block.text).join("\n");
  return [{ text, images }];
}

// A tool's picture, such as a screenshot or an image file it read, is shown smaller than one you sent; a bigger one stays
// in the transcript only.
const TOOL_IMAGE_DATA_LIMIT = 2 * 1024 * 1024;
const IMAGES_PER_TOOL = 4;
const TOOL_USE_ID_LIMIT = 100;

const isToolImage = (block) => isShownImage(block) && block.source.data.length <= TOOL_IMAGE_DATA_LIMIT;

// The images a tool call gave back, by the id of the call, so they show in that call's entry.
function toolImagesOf(record) {
  const content = record?.type === "user" ? record.message?.content : null;
  if (!Array.isArray(content)) return [];
  return content
    .filter((block) => block?.type === "tool_result" && typeof block.tool_use_id === "string" && Array.isArray(block.content))
    .map((block) => ({
      toolUseId: block.tool_use_id.slice(0, TOOL_USE_ID_LIMIT),
      images: block.content.filter(isToolImage).slice(0, IMAGES_PER_TOOL).map((image) => ({ mediaType: image.source.media_type, data: image.source.data })),
    }))
    .filter(({ images }) => images.length > 0);
}

// What the agent wrote to the user between its tools, with secrets masked, the images you sent with your messages and the
// images its tools gave back.
export function claudeTranscriptNewsOf(lines, now = Date.now()) {
  const records = lines.map(parsedOrNull);
  return {
    narration: records.flatMap((record) => narrationOf(record, now)),
    promptImages: records.flatMap(promptImagesOf),
    toolImages: records.flatMap(toolImagesOf),
  };
}

export const claudeNarrationOf = (lines, now = Date.now()) => claudeTranscriptNewsOf(lines, now).narration;
