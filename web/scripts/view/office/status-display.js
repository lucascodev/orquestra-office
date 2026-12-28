import { STATUS_TEXT } from "../../data/text/pt-br/statuses.js";

const LOOKS = {
  working: { glyph: "⋯", color: "var(--accent)" },
  reviewing: { glyph: "⋯", color: "var(--info)" },
  needs_you: { glyph: "●", color: "var(--warning)" },
  waiting: { glyph: "●", color: "var(--info)" },
  break: { glyph: "✓", color: "var(--success)" },
  blocked: { glyph: "✗", color: "var(--danger)" },
  idle: { glyph: "○", color: "var(--muted)" },
};

/** How each status looks and what it is called on the screen. */
export const STATUS = Object.fromEntries(Object.entries(LOOKS).map(([status, look]) => [status, { label: STATUS_TEXT[status].label, sentence: STATUS_TEXT[status].sentence, ...look }]));

export const describeStatus = (status) => (Object.hasOwn(STATUS, status) ? STATUS[status] : STATUS.idle).label;
