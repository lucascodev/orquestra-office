import { AGENTS_CARD_TEXT } from "../../data/text/pt-br/agents-card.js";
import { themeById } from "../../data/themes.js";
import { renderAgentPortrait } from "../shared/agent-portrait.js";
import { esc } from "../shared/escape-html.js";
import { STATUS } from "../office/status-display.js";

const PERCENT = 100;

const accountBadge = (label) => (label ? `<span class="hq-agent-account" title="${esc(AGENTS_CARD_TEXT.account(label))}">${esc(label.slice(0, 1).toUpperCase())}</span>` : "");

function memberRow(member) {
  const status = STATUS[member.status] ?? STATUS.idle;
  const role = member.role ?? (member.isSubagent ? "" : AGENTS_CARD_TEXT.main);
  return `<li class="hq-agent${member.isSubagent ? " is-subagent" : ""}">
      <button type="button" class="hq-agent-button" data-agent="${esc(member.key)}" aria-label="${esc(AGENTS_CARD_TEXT.open(member.name))}: ${esc(status.sentence)}${member.doing ? `, ${esc(member.doing)}` : ""}">
        ${renderAgentPortrait(member.key)}
        <span class="hq-agent-main">
          <span class="hq-agent-line"><b class="hq-agent-name">${esc(member.name)}</b>${accountBadge(member.account)}${role ? `<span class="hq-agent-role">${esc(role)}</span>` : ""}</span>
          <span class="hq-agent-doing">${esc(member.doing || status.sentence)}</span>
        </span>
        <span class="hq-agent-dot" style="--dot:${esc(status.color)}" aria-hidden="true"></span>
      </button>
      ${member.children.length ? `<p class="hq-agent-subcount">${AGENTS_CARD_TEXT.subagents(member.children.length)}</p><ul class="hq-agent-children">${member.children.map(memberRow).join("")}</ul>` : ""}
    </li>`;
}

function tasksBar(tasks) {
  if (!tasks) return "";
  const share = tasks.total === 0 ? 0 : Math.round((tasks.done / tasks.total) * PERCENT);
  return `<div class="hq-agents-tasks"><span class="hq-agents-bar" style="--share:${share}%" aria-hidden="true"></span><span>${AGENTS_CARD_TEXT.tasks(tasks.done, tasks.total)}</span></div>`;
}

function projectBlock(project) {
  const theme = themeById(project.themeId);
  return `<section class="hq-agents-project" style="--project:${esc(theme.rug)}" aria-label="${esc(project.name)}, ${AGENTS_CARD_TEXT.agentsSpoken(project.count)}">
      <header class="hq-agents-head">
        <button type="button" class="hq-agents-name" data-project="${esc(project.key)}">${esc(project.name)}</button>
        <span class="hq-count" aria-hidden="true">${project.count}</span>
        <span class="hq-agents-accounts">${project.accounts.map(accountBadge).join("")}</span>
      </header>
      <p class="hq-agents-path" title="${esc(project.key)}">${esc(project.key)}</p>
      ${tasksBar(project.tasks)}
      <ul class="hq-agents-list">${project.members.map(memberRow).join("")}</ul>
    </section>`;
}

/** The agents card: each project with its agents, their faces, accounts, roles and what they are doing, subagents under their session. */
export function renderAgentsCard(roster) {
  const body = roster.length ? roster.map(projectBlock).join("") : `<p class="hq-empty">${AGENTS_CARD_TEXT.empty}</p>`;
  return `<h2 class="hq-heading">${AGENTS_CARD_TEXT.title}</h2>${body}`;
}
