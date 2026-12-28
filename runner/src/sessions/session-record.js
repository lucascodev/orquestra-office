const TITLE_LIMIT = 120;
const LINE_BREAKS = /\s+/g;

// The first and last lines of a piece are often cut in half, so what does not parse is skipped.
function entriesOf(piece) {
  return piece.split("\n").flatMap((line) => {
    try {
      const entry = JSON.parse(line);
      return entry && typeof entry === "object" ? [entry] : [];
    } catch {
      return [];
    }
  });
}

const textIn = (entry, field) => (typeof entry[field] === "string" ? entry[field].replace(LINE_BREAKS, " ").trim() : "");

const lastTextIn = (entries, type, field) => textIn(entries.findLast((entry) => entry.type === type && textIn(entry, field)) ?? {}, field);

/**
 * What the list needs to know about a session, from the start and the end of its record. The folder is the one it started
 * in, which is where Claude Code looks for it. The title prefers the name the person gave, then Claude Code's, then the
 * last message.
 */
export function describeRecord({ id, lastActiveAt, head, tail }) {
  const first = entriesOf(head);
  const all = [...first, ...entriesOf(tail)];
  const title = lastTextIn(all, "custom-title", "customTitle") || lastTextIn(all, "ai-title", "aiTitle") || lastTextIn(all, "last-prompt", "lastPrompt");
  return {
    id, lastActiveAt, title: title.slice(0, TITLE_LIMIT),
    folder: textIn(first.find((entry) => textIn(entry, "cwd")) ?? {}, "cwd"),
    gitBranch: textIn(all.findLast((entry) => textIn(entry, "gitBranch")) ?? {}, "gitBranch"),
  };
}
