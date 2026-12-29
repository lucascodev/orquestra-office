import { esc } from "../shared/escape-html.js";

const DIFF_SIGNS = { add: "+", del: "−", same: " " };

const numberOf = (number) => `<span class="diff-number" aria-hidden="true">${number ?? ""}</span>`;

/** One line of a diff behind its sign, and behind its number in the file when the caller knows the numbers. */
export function renderDiffLine({ kind, text, number }) {
  return `<span class="diff-line ${kind}">${number === undefined ? "" : numberOf(number)}<span class="diff-sign" aria-hidden="true">${DIFF_SIGNS[kind]}</span>${esc(text)}</span>`;
}
