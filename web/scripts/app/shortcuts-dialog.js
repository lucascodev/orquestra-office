import { readPreference, writePreference } from "../infra/local-preferences.js";
import { renderShortcuts } from "../view/hud/shortcuts-view.js";

const OFF_KEY = "office.pageShortcutsOff";
const OFF = "1";

// Single keys can get in the way of whoever dictates or presses keys by accident, so they can be turned off.
export function createShortcutsDialog({ dialog }) {
  const toggle = dialog.querySelector("[data-shortcuts-on]");
  dialog.querySelector("[data-shortcuts-list]").innerHTML = renderShortcuts();
  toggle.checked = readPreference(OFF_KEY) !== OFF;
  toggle.addEventListener("change", () => writePreference(OFF_KEY, toggle.checked ? null : OFF));
  dialog.querySelector("[data-shortcuts-close]").addEventListener("click", () => dialog.close());

  return { show: () => dialog.open || dialog.showModal(), areOn: () => toggle.checked };
}
