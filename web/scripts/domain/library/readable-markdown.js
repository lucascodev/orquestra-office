const FRONT_MATTER = /^\uFEFF?---\n[\s\S]*?\n---(?:\n|$)/;
// Code comes first in the pattern, so what looks like a tag inside it stays as written.
const CODE_OR_MARKUP = /(^```[\s\S]*?(?:^```|$(?![\s\S]))|`[^`\n]+`)|<!--[\s\S]*?(?:-->|$(?![\s\S]))|<\/?[a-z][\w-]*(?:\s[^<>]*)?\/?>/gim;
const EMPTY_LINES = /\n[ \t]*(?:\n[ \t]*){2,}/g;

// Documentation often wraps its header in HTML, which the page never runs: the tags go and what they say stays.
export function readableMarkdown(text) {
  return text.replace(FRONT_MATTER, "").replace(CODE_OR_MARKUP, (_, code) => code ?? "").replace(EMPTY_LINES, "\n\n").trim();
}
