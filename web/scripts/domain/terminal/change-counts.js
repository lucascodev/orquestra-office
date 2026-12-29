import { diffLines, isClippedDetail } from "./terminal-format.js";
import { linesOf } from "./line-preview.js";

const NO_CHANGES = null;

// How many lines an edit added and removed; a written file adds all of its lines, unless only its start was kept.
export function changeCountsOf(format, detail) {
  if (!detail) return NO_CHANGES;
  if (format === "diff") {
    const lines = diffLines(detail);
    return { added: lines.filter(({ kind }) => kind === "add").length, removed: lines.filter(({ kind }) => kind === "del").length };
  }
  if (isClippedDetail(detail)) return NO_CHANGES;
  return { added: linesOf(detail).length, removed: 0 };
}
