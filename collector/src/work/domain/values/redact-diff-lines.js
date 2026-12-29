import { redactSecrets } from "./redact-secrets.js";

const KEY_START = /-----BEGIN [A-Z ]{0,40}PRIVATE KEY(?: BLOCK)?-----/;
const KEY_END = /-----END [A-Z ]{0,40}PRIVATE KEY(?: BLOCK)?-----/;
const MASK = "[redacted]";
const MARKER_LENGTH = 1;

// A private key spans many lines and a diff must keep one line for each, so every line of the key is masked on its own.
// A piece of a diff may open in the middle of a key: an end with no start before it covers the lines above it too.
function linesInsideKeys(lines) {
  const inside = new Set();
  let start = lines.findIndex((line) => KEY_START.test(line) || KEY_END.test(line));
  if (start === -1) return inside;
  let isInKey = KEY_END.test(lines[start]) && !KEY_START.test(lines[start]);
  if (isInKey) start = 0;
  for (let index = start; index < lines.length; index += 1) {
    if (KEY_START.test(lines[index])) isInKey = true;
    if (isInKey) inside.add(index);
    if (KEY_END.test(lines[index])) isInKey = false;
  }
  return inside;
}

/** The first lines of a diff with their secrets masked, each still behind its "+", "-" or " " marker. */
export function redactDiffLines(lines, limit) {
  const insideKeys = linesInsideKeys(lines);
  return lines.slice(0, Math.max(limit, 0)).map((line, index) => {
    const marker = line.slice(0, MARKER_LENGTH);
    return `${marker}${insideKeys.has(index) ? MASK : redactSecrets(line.slice(MARKER_LENGTH))}`;
  });
}
