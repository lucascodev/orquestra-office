import { AWAY_TEXT } from "../../data/text/pt-br/away.js";
import { countPhrase } from "../../domain/text/count-phrase.js";
import { fillPhrase } from "../../domain/text/fill-phrase.js";
import { esc } from "../shared/escape-html.js";
import { formatCost, formatDuration } from "../shared/format.js";
import { icon } from "../shared/icons.js";

const LINES_PER_GROUP = 5;
const SEPARATOR = " · ";

const failureText = ({ failure, failed }) => (failure === "error" ? AWAY_TEXT.error : countPhrase(AWAY_TEXT.testsFailed, failed));
const finishedText = ({ turns, isClosed }) => [turns > 0 ? countPhrase(AWAY_TEXT.turns, turns) : "", isClosed ? AWAY_TEXT.closed : ""].filter(Boolean).join(SEPARATOR);

const GROUPS = [
  { id: "waiting", textOf: () => "" },
  { id: "failed", textOf: ({ outcome }) => failureText(outcome) },
  { id: "finished", textOf: ({ outcome }) => finishedText(outcome) },
];

function lineOf({ agentKey, agentName, projectName }, text) {
  const content = `<b>${esc(agentName ?? AWAY_TEXT.someoneGone)}</b> <span class="muted">${esc(projectName)}</span>${text ? `<span class="away-what">${esc(text)}</span>` : ""}`;
  return `<li>${agentName ? `<button type="button" class="away-line" data-agent="${esc(agentKey)}">${content}</button>` : `<span class="away-line">${content}</span>`}</li>`;
}

function groupOf(summary, { id, textOf }) {
  const people = summary[id];
  if (people.length === 0) return "";
  const hidden = people.length - LINES_PER_GROUP;
  const more = hidden > 0 ? `<li class="away-more">${countPhrase(AWAY_TEXT.more, hidden)}</li>` : "";
  return `<section data-away="${id}"><h3 class="hq-heading">${AWAY_TEXT[id]} <span class="hq-count">${people.length}</span></h3>
      <ul>${people.slice(0, LINES_PER_GROUP).map((person) => lineOf(person, textOf(person))).join("")}${more}</ul></section>`;
}

function totalsLine({ requests, runs, failedRuns, costUsd }) {
  const tests = runs > 0 ? [countPhrase(AWAY_TEXT.totals.runs, runs), failedRuns > 0 ? countPhrase(AWAY_TEXT.totals.failedRuns, failedRuns) : ""].filter(Boolean).join(", ") : "";
  const parts = [requests > 0 ? countPhrase(AWAY_TEXT.totals.requests, requests) : "", tests, costUsd > 0 ? formatCost(costUsd) : ""].filter(Boolean);
  return parts.length ? `<p class="away-totals">${esc(parts.join(SEPARATOR))}</p>` : "";
}

/** The card for someone coming back: who waits first, then who failed, then who finished, and the numbers of the period. */
export function renderAway(summary) {
  return `<header class="away-head"><div><h2 class="away-title" id="hq-away-title">${AWAY_TEXT.title}</h2><p class="muted">${esc(fillPhrase(AWAY_TEXT.period, { duration: formatDuration(summary.awayMs) }))}</p></div>
      <button type="button" class="icon-btn" data-away-close aria-label="${AWAY_TEXT.close}" title="${AWAY_TEXT.close}">${icon("close")}</button></header>
    ${GROUPS.map((group) => groupOf(summary, group)).join("")}${totalsLine(summary.totals)}`;
}
