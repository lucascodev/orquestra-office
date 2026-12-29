import { movedCursor, TAB_KEYS } from "../domain/office/option-cursor.js";

/**
 * The tabs of the panel at the bottom of the map, Hoje and Salas: one shows at a time, the arrows move between the tabs
 * and the choice holds while the page is open.
 */
export function createDockTabs({ dock, onChange = () => {} }) {
  const tabs = [...dock.querySelectorAll('[role="tab"]')];
  const panelOf = (tab) => dock.querySelector(`[data-dock-panel="${tab.dataset.dockTab}"]`);

  function select(tab, { isFocused = false } = {}) {
    for (const candidate of tabs) {
      const isSelected = candidate === tab;
      candidate.setAttribute("aria-selected", String(isSelected));
      candidate.tabIndex = isSelected ? 0 : -1;
      panelOf(candidate).hidden = !isSelected;
    }
    if (isFocused) tab.focus();
    onChange();
  }

  dock.addEventListener("click", (event) => {
    const tab = event.target.closest('[role="tab"]');
    if (tab && tabs.includes(tab)) select(tab);
  });

  dock.querySelector('[role="tablist"]').addEventListener("keydown", (event) => {
    const next = movedCursor({ count: tabs.length, index: tabs.indexOf(event.target), key: event.key, keys: TAB_KEYS });
    if (next === null) return;
    event.preventDefault();
    select(tabs[next], { isFocused: true });
  });

  return { show: (name) => select(tabs.find((tab) => tab.dataset.dockTab === name) ?? tabs[0]) };
}
