const SCAN_LIMIT = 8_000;
const TWO_CHAR_JOINERS = new Set(["&&", "||"]);
const ONE_CHAR_JOINERS = new Set([";", "|", "\n"]);
const QUOTES = new Set(["'", "\""]);
const HEREDOC = /^<<-?\s*(['"]?)([\w.-]+)\1/;
const FOLDER_CHANGE = /^(?:cd|pushd|set-location|sl)\s+(.+)$/i;
const ENV_ASSIGNMENT = /^[A-Za-z_]\w*=/;
const PATH_PARTS_SHOWN = 2;

const unquoted = (text) => text.trim().replace(/^(['"])(.*)\1$/, "$2");

// Reads the heredoc body that starts after the current line, up to its terminator line.
function heredocBody(text, from, terminator) {
  const lineEnd = text.indexOf("\n", from);
  if (lineEnd === -1) return { before: text.slice(from), body: "", end: text.length };
  const lines = text.slice(lineEnd + 1).split("\n");
  const last = lines.findIndex((line) => line.trim() === terminator);
  const bodyLines = last === -1 ? lines : lines.slice(0, last + 1);
  const body = bodyLines.join("\n");
  return { before: text.slice(from, lineEnd), body, end: lineEnd + 1 + body.length };
}

/**
 * The steps of a shell command, split where the shell itself would run the next one: && || ; | and line breaks outside
 * quotes and $( ). A heredoc stays inside the step that feeds it. Each step says what joins it to the next.
 */
export function splitShellSteps(command) {
  const text = String(command ?? "").slice(0, SCAN_LIMIT);
  const steps = [];
  let current = "";
  let quote = null;
  let depth = 0;
  let script = null;
  const close = (joiner) => {
    if (current.trim()) steps.push({ text: current.trim(), joiner, script });
    current = "";
    script = null;
  };
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    const pair = text.slice(index, index + 2);
    if (quote) {
      current += char;
      if (char === "\\" && quote === "\"") current += text[++index] ?? "";
      else if (char === quote) quote = null;
    } else if (QUOTES.has(char)) {
      quote = char;
      current += char;
    } else if (char === "\\") {
      current += char + (text[++index] ?? "");
    } else if (pair === "$(") {
      depth += 1;
      current += pair;
      index += 1;
    } else if (char === "(") {
      depth += 1;
      current += char;
    } else if (char === ")" && depth > 0) {
      depth -= 1;
      current += char;
    } else if (depth > 0) {
      current += char;
    } else if (HEREDOC.test(text.slice(index))) {
      const [marker, , terminator] = HEREDOC.exec(text.slice(index));
      const { before, body, end } = heredocBody(text, index + marker.length, terminator);
      current += marker + before;
      script = { lineCount: Math.max(0, body.split("\n").length - 1), body };
      index = end - 1;
      close("\n");
    } else if (TWO_CHAR_JOINERS.has(pair)) {
      close(pair);
      index += 1;
    } else if (ONE_CHAR_JOINERS.has(char)) {
      close(char);
    } else {
      current += char;
    }
  }
  close("");
  return steps;
}

const SHELL_KEYWORDS = new Set(["for", "while", "until", "if", "then", "else", "elif", "do", "done", "fi", "case", "esac", "in", "{", "}", "!"]);

// The program a step runs; a loop header, a bare "done" or a move to another folder runs none of its own.
export function programOf(step) {
  if (FOLDER_CHANGE.test(step.text)) return "";
  const words = step.text.split(/\s+/);
  if (["for", "while", "until", "case"].includes(words[0])) return "";
  return words.find((word) => !ENV_ASSIGNMENT.test(word) && !SHELL_KEYWORDS.has(word)) ?? "";
}

// The last folders of a path, enough to tell one worktree from another without the whole machine path.
function shortFolder(path) {
  const parts = unquoted(path).replace(/\\/g, "/").split("/").filter(Boolean);
  return parts.slice(-PATH_PARTS_SHOWN).join("/");
}

/** A command as the history shows it: the folder it moved to first, the steps after that and the programs they run. */
export function shellCommandOf(command) {
  const steps = splitShellSteps(command);
  let folder = null;
  let first = 0;
  while (first < steps.length && FOLDER_CHANGE.test(steps[first].text) && steps[first].joiner !== "|") {
    folder = shortFolder(FOLDER_CHANGE.exec(steps[first].text)[1]);
    first += 1;
  }
  const shown = steps.slice(first);
  return { folder, steps: shown, programs: shown.map(programOf).filter(Boolean) };
}

const LINE_BREAK_AFTER = { "&&": " &&", "||": " ||", ";": ";", "\n": "", "|": "" };

// One step per line, pipes indented under the step they read from, so a long chain reads top to bottom.
// A script a step carries is not in the text: it reads on its own, in its language.
export function formatShellSteps(steps) {
  return steps.map((step, index) => {
    const isPiped = index > 0 && steps[index - 1].joiner === "|";
    const trailing = step.joiner === "|" || index === steps.length - 1 ? "" : LINE_BREAK_AFTER[step.joiner] ?? "";
    return `${isPiped ? "  | " : ""}${step.text}${trailing}`;
  }).join("\n");
}
