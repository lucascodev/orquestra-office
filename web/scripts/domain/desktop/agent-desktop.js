import { isScreenLit } from "../office/agent-status.js";
import { agentActionText } from "../office/agent-action-text.js";
import { diffLines } from "../terminal/terminal-format.js";
import { browserVisit, isBrowsing } from "./browser-visit.js";
import { terminalLines } from "./terminal-lines.js";

export const WINDOW = Object.freeze({ BROWSER: "browser", EDITOR: "editor", READER: "reader", CHECKLIST: "checklist", FAILED: "failed", WAITING: "waiting" });

const WAITING_STATUSES = new Set(["needs_you", "waiting"]);
const CHECKLIST_ACTIVITIES = new Set(["planning", "thinking", "delegating"]);
const EDITED = new Set(["edit-file", "write-file"]);
const READ = "read-file";
const EDITOR_LINES = 14;
const ACCENTS = /[\u0300-\u036f]/g;
const NOT_IN_A_NAME = /[^a-z0-9.]+/g;
const EDGE_DASHES = /^-+|-+$/g;

// As a Linux machine writes a user or a computer: small letters, no accents and no spaces.
const machineName = (text) => String(text ?? "").normalize("NFD").replace(ACCENTS, "").toLowerCase().replace(NOT_IN_A_NAME, "-").replace(EDGE_DASHES, "");

const lastTool = (entries) => entries.findLast(({ kind }) => kind === "tool");

function editorWindow(agent, entries) {
  const edit = entries.findLast(({ kind, summaryId }) => kind === "tool" && EDITED.has(summaryId));
  const lines = !edit ? [] : edit.summaryId === "edit-file" ? diffLines(edit.detail) : String(edit.detail ?? "").split("\n").map((text) => ({ kind: "add", text }));
  return { kind: WINDOW.EDITOR, file: edit?.subject ?? agent.subject ?? null, lines: lines.slice(0, EDITOR_LINES) };
}

function windowOf(agent, entries) {
  const last = lastTool(entries);
  if (WAITING_STATUSES.has(agent.status)) return { kind: WINDOW.WAITING, text: agentActionText(agent), asksPermission: agent.actionId === "permission-requested" };
  if (agent.activity === "failed") return { kind: WINDOW.FAILED, text: agentActionText(agent) };
  if (agent.activity === "web" || isBrowsing(last)) return { kind: WINDOW.BROWSER, ...browserVisit(entries) };
  if (agent.activity === "terminal" || agent.actionId === "using-connector") return null;
  if (CHECKLIST_ACTIVITIES.has(agent.activity)) {
    const items = agent.checklist?.items ?? [];
    return items.length > 0 ? { kind: WINDOW.CHECKLIST, items: items.map(({ text, status }) => ({ text, status })) } : null;
  }
  // A search in the code has no file to show: it is the terminal that tells it.
  if (agent.activity === "reading") {
    const file = last?.summaryId === READ ? last.subject : agent.subject;
    return file ? { kind: WINDOW.READER, file } : null;
  }
  return agent.activity === "editing" ? editorWindow(agent, entries) : null;
}

/**
 * What is on the computer of an agent at work: a terminal with what it has been doing and, over it, the window of what it is on.
 * Null when the computer is off. "entries" is its history, or null while the page has not read it.
 */
export function agentDesktop(agent, { projectName, entries = null }) {
  if (!isScreenLit(agent)) return null;
  return {
    user: machineName(agent.name) || "agente",
    folder: machineName(projectName) || "projeto",
    isBusy: !WAITING_STATUSES.has(agent.status),
    lines: terminalLines({ entries, log: agent.log }),
    window: windowOf(agent, entries ?? []),
  };
}
