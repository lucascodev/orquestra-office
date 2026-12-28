import { AGENT_SHEET_TEXT } from "../data/text/pt-br/agent-sheet.js";

const LABELS = AGENT_SHEET_TEXT.copy;
const LABEL_MS = 1_600;

// Over plain http on the local network the browser gives the page no clipboard; there the button is not offered.
export function setUpCopyButtons(root) {
  for (const button of root.querySelectorAll("[data-copy-text]")) {
    button.hidden = !navigator.clipboard;
    button.textContent = LABELS.idle;
  }
}

export async function copyTextOf(button) {
  const outcome = await navigator.clipboard.writeText(button.dataset.copyText).then(() => "done", () => "failed");
  button.textContent = LABELS[outcome];
  setTimeout(() => { button.textContent = LABELS.idle; }, LABEL_MS);
}
