import { ROOMS_TEXT } from "../../data/text/pt-br/rooms.js";
import { STATUS_TEXT } from "../../data/text/pt-br/statuses.js";
import { themeById } from "../../data/themes.js";
import { countPhrase } from "../../domain/text/count-phrase.js";
import { esc } from "../shared/escape-html.js";
import { STATUS } from "../office/status-display.js";

const WHOLE = { kind: "whole" };
const people = (count) => (count === 0 ? ROOMS_TEXT.nobody : countPhrase(ROOMS_TEXT.people, count));
const counted = ({ status, count }) => countPhrase(STATUS_TEXT[status].counted, count);
const currentMark = (current, kind, id) => (current?.kind === kind && (kind === "whole" || current.id === id) ? ' aria-current="true"' : "");

function chipOf(project) {
  const [headline] = project.byStatus;
  if (!headline) return `<span class="hq-chip is-empty" aria-hidden="true">${esc(ROOMS_TEXT.empty)}</span>`;
  const { glyph, color } = STATUS[headline.status];
  return `<span class="hq-chip" style="color:${esc(color)}" aria-hidden="true">${esc(glyph)} ${headline.count}</span>`;
}

function projectItem(project, current) {
  const theme = themeById(project.themeId);
  const isUrgent = project.byStatus[0]?.status === "needs_you";
  const description = project.byStatus.length > 0 ? project.byStatus.map(counted).join(", ") : ROOMS_TEXT.nobodyNow;
  return `<li><button type="button" class="hq-room${isUrgent ? " is-urgent" : ""}" data-project="${esc(project.key)}"${currentMark(current, "project", project.key)}>
      <span class="hq-swatch" style="--swatch:${esc(theme.rug)};--swatch-edge:${esc(theme.divider)}" aria-hidden="true"></span>
      <span class="hq-room-name">${esc(project.name)}</span>${chipOf(project)}<span class="sr-only">: ${esc(description)}</span>
    </button></li>`;
}

const areaItem = (area, current) => `<li><button type="button" class="hq-room" data-area="${esc(area.id)}"${currentMark(current, "area", area.id)}>
      <span class="hq-room-name">${esc(area.name)}</span><span class="hq-count" aria-hidden="true">${area.count}</span><span class="sr-only">: ${people(area.count)}</span>
    </button></li>`;

// The room the camera last went to is marked current; once the person moves the camera by hand, none is.
export function renderAreaList(census, current = WHOLE) {
  const projects = census.projects.length > 0
    ? `<ul class="hq-room-list">${census.projects.map((project) => projectItem(project, current)).join("")}</ul>`
    : `<p class="hq-empty">${esc(ROOMS_TEXT.noProject)}</p>`;
  return `<button type="button" class="hq-room is-whole" data-frame="whole"${currentMark(current, "whole")}>
      <span class="hq-swatch is-whole" aria-hidden="true"></span><span class="hq-room-name">${esc(ROOMS_TEXT.whole)}</span><span class="hq-count" aria-hidden="true">${census.total}</span><span class="sr-only">: ${people(census.total)}</span>
    </button>
    <h2 class="hq-heading">${esc(ROOMS_TEXT.islands)}</h2>
    ${projects}
    <h2 class="hq-heading">${esc(ROOMS_TEXT.commonAreas)}</h2>
    <ul class="hq-room-list">${census.areas.map((area) => areaItem(area, current)).join("")}</ul>
    <p class="hq-hint">${esc(ROOMS_TEXT.hint)}</p>`;
}
