import { TOOL_SUMMARY } from "../shared/claude/tool-summary-ids.js";
import { clip } from "../shared/text/clip.js";
import { planTextOf } from "../work/domain/plan-text.js";

const HEADING = /^#{1,6}\s+(.+?)\s*#*\s*$/m;
const TITLE_LIMIT = 160;
// The page reads a detail ending in this as only the start of the text.
const CLIP_MARK = "…";

// The plan an agent hands in for approval reads as the document it is, named by its first heading, with secrets masked;
// an input with no plan in it stays as it came.
export function planFieldsOf(toolInput) {
  const plan = planTextOf(toolInput?.plan);
  if (!plan) return {};
  const title = HEADING.exec(plan.text)?.[1] ?? null;
  return {
    summaryId: TOOL_SUMMARY.PRESENT_PLAN,
    subject: title === null ? null : clip(title, TITLE_LIMIT),
    detail: plan.isTruncated ? `${plan.text}${CLIP_MARK}` : plan.text,
  };
}
