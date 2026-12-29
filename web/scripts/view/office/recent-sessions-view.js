import { NEW_SESSION_TEXT as TEXT } from "../../data/text/pt-br/new-session.js";
import { fillPhrase } from "../../domain/text/fill-phrase.js";
import { esc } from "../shared/escape-html.js";
import { ago } from "../shared/format.js";

const SEPARATOR = " · ";

const factsOf = ({ gitBranch, lastActiveAt }, state) => [state, ago(lastActiveAt), gitBranch].filter(Boolean).map(esc).join(SEPARATOR);

const choice = (id, content, isChecked = false) => `<label class="recent-session"><input type="radio" name="resume" value="${esc(id)}"${isChecked ? " checked" : ""}> <span>${content}</span></label>`;

const closedSession = (session) => choice(session.id, `<b>${esc(session.title)}</b><small>${factsOf(session)}</small>`);

function openSession(session) {
  const seeAgent = session.agentKey
    ? `<button type="button" class="btn btn-sm btn-secondary" data-see-agent="${esc(session.agentKey)}" aria-label="${esc(fillPhrase(TEXT.seeAgentOf, { title: session.title }))}">${esc(TEXT.seeAgent)}</button>`
    : "";
  return `<div class="recent-session is-open"><span><b>${esc(session.title)}</b><small>${factsOf(session, TEXT.open)}. ${esc(TEXT.openNote)}</small></span>${seeAgent}</div>`;
}

/** The choices of the new session dialog: a fresh conversation, or one of the folder's. An open one can be seen, not chosen. */
export function renderRecentSessions(sessions) {
  if (sessions.length === 0) return "";
  return `<legend>${esc(TEXT.recentTitle)}</legend><div class="recent-sessions">
    ${choice("", `<b>${esc(TEXT.fresh)}</b>`, true)}${sessions.map((session) => (session.isOpen ? openSession(session) : closedSession(session))).join("")}</div>`;
}
