import { clipText } from "../text/clip-text.js";

const PREVIEW_LIMIT = 160;
const SKIPPED_LINE = /^\s*(#|```|\||[-*_]{3,}\s*$|<)/;
const MARKS = /(\*\*|__|`|^\s*(?:[-*+]|\d+[.)])\s+|^\s*>\s?|\[([^\]]*)\]\([^)]*\))/g;

// The first sentence-like line of a Markdown text, without its marks, to stand for the whole text while it is closed.
export function textPreviewOf(markdown) {
  const line = String(markdown ?? "").split("\n").find((candidate) => candidate.trim() && !SKIPPED_LINE.test(candidate)) ?? "";
  return clipText(line.replace(MARKS, (match, mark, linkText) => linkText ?? "").trim(), PREVIEW_LIMIT);
}
