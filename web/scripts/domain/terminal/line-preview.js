// Fewer hidden lines than this are not worth a "more lines" button: they are shown.
const MIN_HIDDEN_LINES = 2;

// Which lines a long text shows closed: the first `head` and the last `tail`; the rest open on request.
export function linePreviewOf(lineCount, { head, tail = 0 }) {
  const hiddenCount = lineCount - head - tail;
  if (hiddenCount < MIN_HIDDEN_LINES) return { headEnd: lineCount, tailStart: lineCount, hiddenCount: 0 };
  return { headEnd: head, tailStart: lineCount - tail, hiddenCount };
}

export const linesOf = (text) => (text ? String(text).replace(/\n$/, "").split("\n") : []);
