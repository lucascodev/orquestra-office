import { PERMISSION_APPROVAL_TEXT } from "../../data/text/pt-br/permission-approval.js";
import { esc } from "./escape-html.js";

// What "don't ask again" lets through from now on, in the words Claude Code suggested; nothing when it suggested none.
export function renderRememberedRules(rules) {
  if (!Array.isArray(rules) || rules.length === 0) return "";
  const items = rules.map((rule) => `<li><code>${esc(rule)}</code></li>`).join("");
  return `
    <div class="remembered-rules"><span>${PERMISSION_APPROVAL_TEXT.rememberLabel}</span><ul>${items}</ul></div>`;
}
