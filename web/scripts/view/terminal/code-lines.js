import { HISTORY_TEXT } from "../../data/text/pt-br/terminal-history.js";
import { highlight } from "../shared/highlight-code.js";
import { splitHighlightedLines } from "./highlighted-lines.js";
import { clampedLines } from "./line-clamp.js";

export const copyButton = () => `<button type="button" class="copy-btn" data-copy>${HISTORY_TEXT.copy}</button>`;

// Code the agent wrote, numbered as an editor shows it.
export function renderNumberedLines(code, language, preview, key) {
  const lines = splitHighlightedLines(highlight(code, language)).map((html, index) => `<span class="line numbered" data-n="${index + 1}"><span>${html}</span></span>`);
  return clampedLines(lines, preview, { key, className: "is-code hljs" });
}
