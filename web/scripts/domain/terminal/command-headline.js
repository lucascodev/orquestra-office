import { clipText } from "../text/clip-text.js";

const HEADLINE_LIMIT = 140;
// Agents start most commands by moving to the folder they work in; the headline skips that to show what actually runs.
const LEADING_CD = /^(?:\s*cd\s+(?:"[^"]*"|'[^']*'|\S+)\s*(?:&&|;)\s*)+/;
const SPACES = /\s+/g;

export function commandHeadline(command) {
  const withoutCd = String(command ?? "").replace(LEADING_CD, "");
  const firstLine = withoutCd.split("\n").map((line) => line.trim()).find(Boolean) ?? "";
  return clipText(firstLine.replace(SPACES, " "), HEADLINE_LIMIT);
}
