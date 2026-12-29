const SPAN_TAG = /<span[^>]*>|<\/span>/g;
const CLOSE_TAG = "</span>";

// Highlighted code cut into lines that each stand alone: a span still open at a line's end closes there and opens again on the next.
export function splitHighlightedLines(html) {
  const open = [];
  return String(html).split("\n").map((line) => {
    const reopened = open.join("");
    for (const [tag] of line.matchAll(SPAN_TAG)) {
      if (tag === CLOSE_TAG) open.pop();
      else open.push(tag);
    }
    return `${reopened}${line}${CLOSE_TAG.repeat(open.length)}`;
  });
}
