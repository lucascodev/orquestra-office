import { decisionForKey } from "../domain/office/decision-shortcuts.js";
import { pageShortcutFor } from "../domain/office/page-shortcuts.js";

const TYPING_TARGETS = "input, textarea, select, [contenteditable]";
const OPEN_DIALOG = "dialog[open]";

const pressOf = (event) => ({
  key: event.key,
  hasModifier: event.ctrlKey || event.altKey || event.metaKey,
  isTyping: Boolean(event.target.closest?.(TYPING_TARGETS)),
});

// Unlike A and N, these listen on the whole page: none of them decides anything, and areOn lets the person turn them off.
export function listenForPageShortcuts(onShortcut, { areOn }) {
  document.addEventListener("keydown", (event) => {
    if (event.repeat || event.defaultPrevented || !areOn()) return;
    const shortcut = pageShortcutFor({ ...pressOf(event), isDialogOpen: Boolean(document.querySelector(OPEN_DIALOG)) });
    if (!shortcut) return;
    event.preventDefault();
    onShortcut(shortcut);
  });
}

// Listens on the given element only, so A and N do nothing while the focus is anywhere else on the page. canAllowByKey says
// whether the request shown now may be allowed by its key at all.
export function listenForDecisionKeys(scope, onDecision, { canAllowByKey = () => true } = {}) {
  scope.addEventListener("keydown", (event) => {
    if (event.repeat) return;
    const decision = decisionForKey({ ...pressOf(event), canAllowByKey: canAllowByKey() });
    if (!decision) return;
    event.preventDefault();
    onDecision(decision);
  });
}
