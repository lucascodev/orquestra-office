import { DELEGATION_PHASE } from "../office/domain/delegation-constants.js";
import { DELEGATE_TOOLS } from "../shared/claude/tool-names.js";
import { clip } from "../shared/text/clip.js";

const AGENT_TYPE_LIMIT = 40;
const DESCRIPTION_LIMIT = 160;
const PROMPT_LIMIT = 4_000;
const TOOL_USE_ID_LIMIT = 100;
const DELIVERED_STATUS = "completed";
const AGENT_ID = /^[\w-]{1,64}$/;
// The tool result of a background launch says "agentId: a87a33c0fcdae7c66" in its text when the structured field is missing.
const AGENT_ID_IN_TEXT = /\bagentId:\s*([\w-]{1,64})/;

const agentIdOrNull = (value) => (typeof value === "string" && AGENT_ID.test(value) ? value : null);

function textsOf(response) {
  if (typeof response === "string") return [response];
  const content = Array.isArray(response?.content) ? response.content : [];
  return content.map((block) => block?.text).filter((text) => typeof text === "string");
}

function launchedAgentIdOf(response) {
  const known = agentIdOrNull(response?.agentId) ?? agentIdOrNull(response?.agent_id);
  if (known) return known;
  return textsOf(response).map((text) => AGENT_ID_IN_TEXT.exec(text)?.[1]).find(Boolean) ?? null;
}

function briefOf(payload) {
  const input = payload.tool_input ?? {};
  return {
    toolUseId: typeof payload.tool_use_id === "string" ? payload.tool_use_id.slice(0, TOOL_USE_ID_LIMIT) : null,
    agentType: typeof input.subagent_type === "string" ? input.subagent_type.slice(0, AGENT_TYPE_LIMIT) : null,
    description: clip(input.description, DESCRIPTION_LIMIT),
    prompt: clip(input.prompt, PROMPT_LIMIT),
  };
}

// A call that waited for its subagent comes back with the report; one sent to the background comes back at once.
const phaseOfResult = (response) => (response?.status === DELIVERED_STATUS ? DELEGATION_PHASE.DELIVERED : DELEGATION_PHASE.LAUNCHED);

// What the coordinator asked of a subagent: requested when the Agent call starts, then launched or delivered once its
// result names the agent.
export function claudeDelegationOf(payload) {
  if (!DELEGATE_TOOLS.has(payload?.tool_name)) return null;
  if (payload.hook_event_name === "PreToolUse") return { phase: DELEGATION_PHASE.REQUESTED, ...briefOf(payload) };
  if (payload.hook_event_name !== "PostToolUse") return null;
  const agentId = launchedAgentIdOf(payload.tool_response);
  return agentId ? { phase: phaseOfResult(payload.tool_response), agentId, ...briefOf(payload) } : null;
}
