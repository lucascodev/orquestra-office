import { PEEK_TEXT } from "../../data/text/pt-br/agent-peek.js";
import { agentActionText } from "../../domain/office/agent-action-text.js";
import { statusOf } from "../../domain/office/agent-status.js";
import { queuedText } from "../../domain/office/queued-messages.js";
import { fillPhrase } from "../../domain/text/fill-phrase.js";
import { STATUS } from "../office/status-display.js";
import { esc } from "../shared/escape-html.js";
import { ago } from "../shared/format.js";

const line = (className, text) => (text ? `<p class="${className}">${esc(text)}</p>` : "");

const signalLine = ({ kind, icon, text }) => (kind
  ? `<p class="hq-peek-signal" data-signal="${esc(kind)}"><span class="work-mark">${esc(icon)}</span> ${esc(text)}</p>` : "");

const hint = ([gesture, meaning]) => `<span><kbd>${esc(gesture)}</kbd> ${esc(meaning)}</span>`;

// A glance at one agent without opening its sheet: everything here is in the sheet too.
export function renderAgentPeek(agent, { projectName, signal, queued }) {
  const { glyph, color, sentence } = STATUS[statusOf(agent)];
  const updated = agent.updatedAt ? fillPhrase(PEEK_TEXT.updated, { when: ago(agent.updatedAt) }) : "";
  return `<p class="hq-peek-who"><b>${esc(agent.name)}</b> <span>${esc([agent.label, projectName].filter(Boolean).join(" · "))}</span></p>
    <p class="hq-peek-status"><span style="color:${color}">${glyph}</span> <b>${esc(sentence)}</b></p>
    ${line("hq-peek-action", agentActionText(agent))}
    ${line("hq-peek-task", agent.task)}
    ${signalLine(signal)}
    ${line("hq-peek-when", [queuedText(queued), updated].filter(Boolean).join(" · "))}
    <p class="hq-peek-hints">${PEEK_TEXT.hints.map(hint).join("")}</p>`;
}
