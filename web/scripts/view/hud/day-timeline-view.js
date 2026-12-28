import { DAY_TEXT } from "../../data/text/pt-br/day.js";
import { WORK_SIGNALS } from "../../data/text/pt-br/work-signals.js";
import { countPhrase } from "../../domain/text/count-phrase.js";
import { fillPhrase } from "../../domain/text/fill-phrase.js";
import { esc } from "../shared/escape-html.js";
import { clockTime, formatCost, formatDecimal, formatDuration, hourLabel } from "../shared/format.js";

const TICK_EVERY_HOURS = 4;
const TICK_CLEARANCE = 0.12;
const PERCENT = 100;
const NO_DATA = `<h2 class="hq-day-title">${esc(DAY_TEXT.title)}</h2><p class="hq-empty">${esc(DAY_TEXT.noData)}</p>`;

const percentOf = (share) => `${(share * PERCENT).toFixed(2)}%`;
const twoDigits = (value) => String(value).padStart(2, "0");

function barOf(hour) {
  const classes = ["hq-bar", hour.isMarked ? "is-marked" : "", hour.isNow ? "is-now" : "", !hour.isPast && !hour.isNow ? "is-ahead" : ""].filter(Boolean).join(" ");
  return `<span class="${classes}" style="--level:${hour.level.toFixed(3)}"></span>`;
}

function ticksOf(day) {
  const span = day.until + 1 - day.from;
  const hours = [day.from, ...day.hours.map(({ hour }) => hour).filter((hour) => hour % TICK_EVERY_HOURS === 0 && hour !== day.from), day.until];
  return [...new Set(hours)]
    .map((hour) => ({ hour, at: (hour - day.from) / span }))
    .filter(({ at }) => Math.abs(at - day.nowAt.position) > TICK_CLEARANCE);
}

function hourRow(hour) {
  return `<tr><th scope="row">${hourLabel(hour.hour)}</th><td>${formatDecimal(hour.averageWorking)}</td><td>${esc(countPhrase(DAY_TEXT.requests, hour.needsYouCount))}</td></tr>`;
}

const EVENT_TEXT = WORK_SIGNALS.event;

// The newest test result or approved plan of the day, with a way to the agent's sheet; every field from the agent goes in escaped.
function eventRow(event) {
  if (!event) return "";
  return `
    <div class="hq-day-event">
      <time class="hq-day-event-time">${esc(clockTime(event.at))}</time>
      <p class="hq-day-event-text"><span class="work-mark" data-signal="${esc(event.kind)}" aria-hidden="true">${esc(event.icon)}</span> <b>${esc(event.agentName)}</b> ${esc(event.text)} <span class="muted">${esc(fillPhrase(EVENT_TEXT.where, { project: event.projectName }))}</span></p>
      <button type="button" class="btn btn-sm btn-secondary" data-agent="${esc(event.agentKey)}" aria-label="${esc(fillPhrase(EVENT_TEXT.openSpoken, { name: event.agentName }))}">${esc(EVENT_TEXT.open)}</button>
    </div>`;
}

// The hidden table is inside a box because a table grows to its text and would widen the page on a phone.
export function renderDayTimeline(day, latestEvent = null) {
  if (!day) return `${NO_DATA}${eventRow(latestEvent)}`;
  const now = `${twoDigits(day.nowAt.hour)}:${twoDigits(day.nowAt.minute)}`;
  const ticks = ticksOf(day).map(({ hour, at }) => `<span style="--at:${percentOf(at)}">${hourLabel(hour)}</span>`).join("");
  return `<div class="hq-day-head">
      <h2 class="hq-day-title">${esc(DAY_TEXT.title)}</h2>
      <span>${esc(DAY_TEXT.working)} <b class="hq-figure">${esc(formatDuration(day.totals.workingMs))}</b></span>
      <span>${esc(DAY_TEXT.waiting)} <b class="hq-figure is-warning">${esc(formatDuration(day.totals.needsYouMs))}</b></span>
      <span>${esc(DAY_TEXT.cost)} <b class="hq-figure">${esc(formatCost(day.totals.costUsd))}</b></span>
    </div>
    <div class="hq-bars" style="--hours:${day.hours.length}" aria-hidden="true">${day.hours.map(barOf).join("")}<span class="hq-now" style="--at:${percentOf(day.nowAt.position)}"></span></div>
    <div class="hq-axis" aria-hidden="true">${ticks}<span class="is-now" style="--at:${percentOf(day.nowAt.position)}">${esc(fillPhrase(DAY_TEXT.now, { time: now }))}</span></div>
    <div class="sr-only"><table><caption>${esc(DAY_TEXT.tableCaption)}</caption>
      <thead><tr><th scope="col">${esc(DAY_TEXT.hourColumn)}</th><th scope="col">${esc(DAY_TEXT.workingColumn)}</th><th scope="col">${esc(DAY_TEXT.requestsColumn)}</th></tr></thead>
      <tbody>${day.hours.filter((hour) => hour.isPast || hour.isNow).map(hourRow).join("")}</tbody></table></div>${eventRow(latestEvent)}`;
}
