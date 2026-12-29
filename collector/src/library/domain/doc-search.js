import { foldText } from "../../shared/text/fold-text.js";

const SPACES = /\s+/;
const LINE_BREAK = /\r?\n/;
const HIT_LIMIT = 60;
const EXCERPT_LIMIT = 180;
const LEAD_LENGTH = 50;
const CUT = "…";

function excerptAround(line, at) {
  const text = line.trim();
  const start = Math.max(0, at - LEAD_LENGTH);
  const end = start + EXCERPT_LIMIT;
  return `${start > 0 ? CUT : ""}${text.slice(start, end)}${end < text.length ? CUT : ""}`;
}

// The line that has the most of the words says best why the document was found.
function bestExcerpt(text, words) {
  let best = { count: 0, line: "", at: 0 };
  for (const line of text.split(LINE_BREAK)) {
    const haystack = foldText(line.trim());
    const found = words.map((word) => haystack.indexOf(word)).filter((at) => at >= 0);
    if (found.length > best.count) best = { count: found.length, line, at: Math.min(...found) };
    if (best.count === words.length) break;
  }
  return best.count > 0 ? excerptAround(best.line, best.at) : "";
}

/** The documents that have every word asked, in the title, the path or the text, each with a line that shows it. */
export function searchDocs(docs, query) {
  const words = foldText(query).split(SPACES).filter(Boolean);
  if (words.length === 0) return [];
  const hasEveryWord = ({ path, title, text }) => {
    const haystack = foldText(`${title}\n${path}\n${text}`);
    return words.every((word) => haystack.includes(word));
  };
  return docs.filter(hasEveryWord).slice(0, HIT_LIMIT).map(({ path, text }) => ({ path, excerpt: bestExcerpt(text, words) }));
}
