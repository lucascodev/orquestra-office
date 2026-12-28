import { HISTORY_TEXT } from "../../data/text/pt-br/terminal-history.js";
import { linePreviewOf } from "../../domain/terminal/line-preview.js";
import { countPhrase } from "../../domain/text/count-phrase.js";
import { esc } from "../shared/escape-html.js";

// In one line: inside a pre, a break here would show as an empty line.
function toggleOf(hiddenCount) {
  return `<button type="button" class="clamp-toggle" data-clamp-toggle aria-expanded="false"><span class="when-closed">${esc(countPhrase(HISTORY_TEXT.moreLines, hiddenCount))}</span><span class="when-open">${HISTORY_TEXT.showLess}</span></button>`;
}

// Lines already drawn, shown closed by their start and end; the middle opens in place, and stays open across redraws by its key.
export function clampedLines(lines, preview, { key, className = "" }) {
  const { headEnd, tailStart, hiddenCount } = linePreviewOf(lines.length, preview);
  if (hiddenCount === 0) return `<pre class="lines ${className}">${lines.join("")}</pre>`;
  return `<pre class="lines ${className}" data-clamp-key="${esc(key)}">${lines.slice(0, headEnd).join("")}<span class="clamp-hidden">${lines.slice(headEnd, tailStart).join("")}</span>${toggleOf(hiddenCount)}${lines.slice(tailStart).join("")}</pre>`;
}

// A rendered document shown closed by its top, opening whole on request.
export function clampedBlock(html, { key, className = "" }) {
  return `<div class="clamp-block ${className}" data-clamp-key="${esc(key)}"><div class="clamp-body">${html}</div>
    <button type="button" class="clamp-toggle" data-clamp-toggle aria-expanded="false"><span class="when-closed">${HISTORY_TEXT.showMore}</span><span class="when-open">${HISTORY_TEXT.showLess}</span></button></div>`;
}
