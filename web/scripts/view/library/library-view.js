import { LIBRARY_TEXT } from "../../data/text/pt-br/library.js";
import { readableMarkdown } from "../../domain/library/readable-markdown.js";
import { esc } from "../shared/escape-html.js";
import { ago } from "../shared/format.js";
import { markedWords } from "../shared/marked-words.js";
import { renderDocMarkdown } from "./doc-markdown.js";

export function renderLibraryProjects({ projects, chosenKey }) {
  if (projects.length === 0) return `<option value="">${LIBRARY_TEXT.noProject}</option>`;
  return projects.map(({ key, name, docCount }) => `<option value="${esc(key)}"${key === chosenKey ? " selected" : ""}>${esc(LIBRARY_TEXT.projectOption(name, docCount))}</option>`).join("");
}

function renderDocLink({ path, title, file, excerpt }, { words }, openPath) {
  const line = excerpt ? `<span class="browse-item-text">${markedWords(excerpt, words)}</span>` : "";
  return `<li><button type="button" class="browse-item" data-doc="${esc(path)}"${path === openPath ? ' aria-current="true"' : ""}>
      <b>${markedWords(title, words)}</b><span class="browse-place">${markedWords(file, words)}</span>${line}</button></li>`;
}

function renderFolder({ folder, docs }, index, openPath) {
  return `<section class="browse-group"><h3 class="browse-group-title">${folder ? `<span class="browse-place">${esc(folder)}</span>` : LIBRARY_TEXT.rootFolder} <span class="chip-count">${docs.length}</span></h3><ul>${docs.map((doc) => renderDocLink(doc, index, openPath)).join("")}</ul></section>`;
}

const emptyList = (text) => `<p class="browse-empty">${text}</p>`;

export function renderLibraryList(index, openPath) {
  if (index.projects.length === 0) return emptyList(LIBRARY_TEXT.nothingYet);
  if (index.total === 0) return emptyList(LIBRARY_TEXT.noDocs);
  if (index.foundCount === 0) return emptyList(LIBRARY_TEXT.nothingFound);
  return index.folders.map((folder) => renderFolder(folder, index, openPath)).join("");
}

export function librarySummary({ total, foundCount, words, updatedAt }) {
  if (total === 0) return "";
  const count = words.length > 0 ? LIBRARY_TEXT.foundSummary(foundCount, total) : LIBRARY_TEXT.summary(total);
  return [count, updatedAt ? LIBRARY_TEXT.updated(ago(updatedAt)) : ""].filter(Boolean).join(" · ");
}

export function renderDoc({ path, text, isTruncated }, { titles, cameFrom = null }) {
  const back = cameFrom === null ? "" : `<button type="button" class="btn btn-sm btn-ghost" data-doc-back>${esc(LIBRARY_TEXT.backTo(titles.get(cameFrom) ?? cameFrom))}</button>`;
  const cut = isTruncated ? `<p class="plan-cut">${LIBRARY_TEXT.truncated}</p>` : "";
  return `<header class="doc-head"><button type="button" class="btn btn-sm btn-ghost browse-back" data-back>${LIBRARY_TEXT.backToList}</button>${back}<span class="browse-place">${esc(path)}</span></header>
    <div class="doc-text md">${renderDocMarkdown(readableMarkdown(text), { path, titles })}${cut}</div>`;
}

export function renderOutline(headings) {
  if (headings.length === 0) return "";
  const links = headings.map(({ text, level }, at) => `<li><button type="button" class="outline-link" data-heading="${at}" data-level="${level}">${esc(text)}</button></li>`);
  return `<h3 class="browse-group-title">${LIBRARY_TEXT.outline}</h3><ul>${links.join("")}</ul>`;
}
