import { isPlainObject } from "./plain-object.mjs";

const DENY_MESSAGE_LIMIT = 1_000;
const ANSWER_LIMIT = 2_000;
const MESSAGE_LIMIT = 4_000;
const MESSAGE_COUNT_LIMIT = 10;
const MESSAGES_TOTAL_LIMIT = 20_000;
const MESSAGE_SEPARATOR = "\n\n";
const DEFAULT_DENY_MESSAGE = "Recusado pelo usuário no escritório.";
const MESSAGE_HEADER = "Mensagem do usuário, enviada pelo escritório enquanto você trabalhava:";
// Claude Code keeps up to 10,000 characters of a SessionStart hook's context; the collector already sends less.
const SESSION_CONTEXT_LIMIT = 10_000;

const PLAN_TOOL = "ExitPlanMode";
// The two ways the terminal offers to leave plan mode once the plan is approved; nothing else, bypassPermissions least of all.
const PLAN_MODES = new Set(["acceptEdits", "default"]);
const SUGGESTION_TYPES = new Set(["addRules", "addDirectories"]);

// Every output is built from scratch out of the few fields the contract allows; nothing the collector sends is passed on.
// That keeps updatedPermissions, updatedInput, interrupt, additionalContext and systemMessage out of reach of whoever answers.
// The office only picks among closed choices: "remember" applies the rules Claude Code itself suggested in this request, as
// the terminal's "don't ask again" does, and "mode" picks how edits go after an approved plan.

const isSuggestion = (item) => isPlainObject(item) && SUGGESTION_TYPES.has(item.type) && (item.type !== "addRules" || item.behavior === "allow");

function rememberedOf(payload) {
  const suggestions = Array.isArray(payload?.permission_suggestions) ? payload.permission_suggestions.filter(isSuggestion) : [];
  return suggestions.length > 0 ? { updatedPermissions: suggestions } : null;
}

function planModeOf(payload, mode) {
  if (payload?.tool_name !== PLAN_TOOL || !PLAN_MODES.has(mode)) return null;
  return { updatedPermissions: [{ type: "setMode", mode, destination: "session" }] };
}

function allowOf(decision, payload) {
  const chosen = (decision.remember === true && rememberedOf(payload)) || planModeOf(payload, decision.mode);
  return { behavior: "allow", ...chosen };
}

function permissionDecisionOf(decision, payload) {
  if (decision?.behavior === "allow") return allowOf(decision, payload);
  if (decision?.behavior !== "deny" || (decision.message !== undefined && typeof decision.message !== "string")) return null;
  return { behavior: "deny", message: decision.message?.trim().slice(0, DENY_MESSAGE_LIMIT) || DEFAULT_DENY_MESSAGE };
}

export function permissionOutput(answer, payload) {
  const decision = isPlainObject(answer?.decision) ? permissionDecisionOf(answer.decision, payload) : null;
  return decision ? { hookSpecificOutput: { hookEventName: "PermissionRequest", decision } } : null;
}

const isAnswerText = (value) => typeof value === "string" && value.trim() !== "" && value.length <= ANSWER_LIMIT;

// The answer must cover exactly the questions Claude Code asked, so the office cannot add a question or skip one.
function answersFor(questions, given) {
  if (!isPlainObject(given)) return null;
  const asked = new Set(questions.map((item) => item?.question).filter((text) => typeof text === "string"));
  const keys = Object.keys(given);
  if (asked.size === 0 || keys.length !== asked.size) return null;
  if (!keys.every((key) => asked.has(key) && isAnswerText(given[key]))) return null;
  return Object.fromEntries(keys.map((key) => [key, given[key]]));
}

export function questionOutput(answer, toolInput) {
  const questions = Array.isArray(toolInput?.questions) ? toolInput.questions : [];
  const answers = answersFor(questions, answer?.answers);
  if (!answers) return null;
  return { hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: "allow", updatedInput: { questions, answers } } };
}

function messagesText(messages) {
  let text = "";
  for (const message of messages.slice(0, MESSAGE_COUNT_LIMIT)) {
    const next = `${text}${text ? MESSAGE_SEPARATOR : ""}${message.slice(0, MESSAGE_LIMIT)}`;
    if (next.length > MESSAGES_TOTAL_LIMIT) break;
    text = next;
  }
  return text;
}

export function stopOutput(answer) {
  const messages = answer?.messages;
  if (!Array.isArray(messages) || !messages.every((message) => typeof message === "string")) return null;
  const text = messagesText(messages.filter((message) => message.trim() !== ""));
  return text ? { decision: "block", reason: `${MESSAGE_HEADER}${MESSAGE_SEPARATOR}${text}` } : null;
}

// The project's memory reaches the session as context, and only that: a session with no notes gets no output at all.
export function sessionStartOutput(answer) {
  const context = answer?.context;
  if (typeof context !== "string" || context.trim() === "") return null;
  return { hookSpecificOutput: { hookEventName: "SessionStart", additionalContext: context.slice(0, SESSION_CONTEXT_LIMIT) } };
}
