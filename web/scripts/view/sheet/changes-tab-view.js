import { CHANGES_TEXT } from "../../data/text/pt-br/changes.js";
import { WORK_MARKS } from "../../data/work-marks.js";
import { splitFilePath } from "../../domain/terminal/file-path.js";
import { countPhrase } from "../../domain/text/count-phrase.js";
import { fillPhrase } from "../../domain/text/fill-phrase.js";
import { joinNames } from "../../domain/text/join-names.js";
import { esc } from "../shared/escape-html.js";
import { clockTime } from "../shared/format.js";
import { renderDiffLine } from "../terminal/diff-line.js";
import { renderChangeCounts } from "./change-counts-view.js";

const SEPARATOR = " · ";
const GAP_BETWEEN_PIECES = `<span class="diff-gap" aria-hidden="true">⋯</span>`;

const sumOf = (files, field) => files.reduce((total, file) => total + file[field], 0);

function conflictPhrase(names) {
  return fillPhrase(names.length === 1 ? CHANGES_TEXT.conflict : CHANGES_TEXT.conflictWithMany, { names: joinNames(names) });
}

function changeItem(change, path) {
  const head = [clockTime(change.at), change.isByHelper ? CHANGES_TEXT.byHelper : ""].filter(Boolean).join(SEPARATOR);
  const lines = change.hunks.map((rows) => rows.map(renderDiffLine).join("")).join(GAP_BETWEEN_PIECES);
  const diff = lines ? `<pre class="lines is-code diff change-diff" tabindex="0" aria-label="${esc(fillPhrase(CHANGES_TEXT.diffLabel, { path }))}">${lines}</pre>` : "";
  const missing = change.isClipped ? `<p class="work-muted">${lines ? CHANGES_TEXT.clipped : CHANGES_TEXT.withoutLines}</p>` : "";
  return `<li><p class="change-when">${esc(head)}</p>${diff}${missing}</li>`;
}

function fileItem(file) {
  const { name, folder } = splitFilePath(file.path);
  const hasConflict = file.conflictNames.length > 0;
  const mark = hasConflict ? `<span class="work-mark" data-signal="conflict" aria-hidden="true">${WORK_MARKS.conflict}</span><span class="sr-only">${CHANGES_TEXT.conflictSpoken}, </span>` : "";
  const warning = hasConflict ? `<p class="change-conflict">${esc(conflictPhrase(file.conflictNames))}</p>` : "";
  return `<details class="change-file" data-change-file="${esc(file.path)}">
      <summary>${mark}<span class="change-name" title="${esc(file.path)}"><b>${esc(name)}</b>${folder ? ` <span class="work-muted">${esc(folder)}</span>` : ""}</span>${file.isNew ? `<span class="badge">${CHANGES_TEXT.isNew}</span>` : ""}${renderChangeCounts(file)}</summary>
      ${warning}<ol class="change-list">${file.changes.map((change) => changeItem(change, file.path)).join("")}</ol>
    </details>`;
}

/** The Mudanças tab: every file the agent changed in the session, the last one first, each opening on its numbered lines. */
export function renderChangesTab(files, loading) {
  if (!files) return `<p class="work-empty">${CHANGES_TEXT[loading]}</p>`;
  const note = `<p class="work-note">${CHANGES_TEXT.note}</p>`;
  if (files.length === 0) return `<div class="work-stack"><p class="work-empty">${CHANGES_TEXT.empty}</p>${note}</div>`;
  return `<div class="work-stack">
    <p class="change-total"><b>${countPhrase(CHANGES_TEXT.files, files.length)}</b> ${renderChangeCounts({ added: sumOf(files, "added"), removed: sumOf(files, "removed") })}</p>
    <div class="change-files">${files.map(fileItem).join("")}</div>
    ${note}
  </div>`;
}
