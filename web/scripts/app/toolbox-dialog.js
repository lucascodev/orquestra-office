import { TOOLBOX_TEXT } from "../data/text/pt-br/toolbox.js";
import { EVERYTHING, toolboxShelves } from "../domain/toolbox/toolbox-shelves.js";
import { renderToolbox, renderToolboxFilters, renderToolboxItem, renderToolboxProjects, toolboxSummary } from "../view/office/toolbox-view.js";
import { copyTextOf, setUpCopyButtons } from "./copy-text-button.js";
import { listenForListKeys } from "./list-keys.js";

const NO_FILTERS = Object.freeze({ kind: EVERYTHING, origin: EVERYTHING });
const ITEM = "[data-item]";
// On a narrow screen only one of the two sides fits.
const SIDE = Object.freeze({ LIST: "list", PAGE: "page" });

export function createToolboxDialog({ dialog, control }) {
  const part = (name) => dialog.querySelector(`[data-toolbox-${name}]`);
  const [panes, list, page, filters, projectSelect, search, status] = ["panes", "list", "page", "filters", "project", "search", "status"].map(part);
  let toolbox = null;
  let projectKey = null;
  let chosen = { ...NO_FILTERS };
  let selectedId = null;

  function say(message, { isError = false } = {}) {
    status.textContent = message;
    status.classList.toggle("is-error", isError);
  }

  const showSide = (side) => { panes.dataset.side = side; };
  const listedNow = () => toolboxShelves(toolbox, { projectKey, query: search.value, ...chosen, selectedId });

  function renderPage({ selected, words }) {
    page.innerHTML = renderToolboxItem(selected, words);
    page.scrollTop = 0;
    setUpCopyButtons(page);
  }

  function render() {
    const listed = listedNow();
    projectKey = listed.chosenKey;
    projectSelect.innerHTML = renderToolboxProjects(listed);
    projectSelect.disabled = listed.projects.length === 0;
    filters.innerHTML = renderToolboxFilters(listed);
    list.innerHTML = renderToolbox(listed);
    renderPage(listed);
    say(toolboxSummary(listed));
  }

  function select(id) {
    selectedId = id;
    for (const button of list.querySelectorAll(ITEM)) {
      if (button.dataset.item === id) button.setAttribute("aria-current", "true");
      else button.removeAttribute("aria-current");
    }
    renderPage(listedNow());
    showSide(SIDE.PAGE);
  }

  // Drawing the filters again replaces the one just pressed, which would leave the keyboard nowhere.
  function filterBy({ filter, value }) {
    chosen = { ...chosen, [filter]: value };
    render();
    filters.querySelector(`[data-filter="${filter}"][data-value="${value}"]`)?.focus();
  }

  function clearFilters() {
    chosen = { ...NO_FILTERS };
    search.value = "";
    render();
    search.focus();
  }

  function goBackToList() {
    showSide(SIDE.LIST);
    list.querySelector("[aria-current]")?.focus();
  }

  projectSelect.addEventListener("change", () => {
    projectKey = projectSelect.value;
    render();
  });
  search.addEventListener("input", () => {
    showSide(SIDE.LIST);
    render();
  });
  filters.addEventListener("click", (event) => {
    const button = event.target.closest("[data-filter]");
    if (button) filterBy(button.dataset);
  });
  list.addEventListener("click", (event) => {
    const button = event.target.closest(ITEM);
    if (button) select(button.dataset.item);
    else if (event.target.closest("[data-clear-filters]")) clearFilters();
  });
  page.addEventListener("click", (event) => {
    const copy = event.target.closest("[data-copy-text]");
    if (copy) copyTextOf(copy);
    else if (event.target.closest("[data-back]")) goBackToList();
  });
  part("close").addEventListener("click", () => dialog.close());
  listenForListKeys({ list, search, itemSelector: ITEM });

  function clear() {
    for (const element of [filters, list, page]) element.innerHTML = "";
    search.value = "";
    chosen = { ...NO_FILTERS };
    selectedId = null;
    showSide(SIDE.LIST);
  }

  return {
    // Opened from a room, it starts on that room's project; otherwise it stays on the one seen last. Opened from a plugin,
    // it starts on what that plugin brings.
    async show(preferredProjectKey = null, { pluginName = null } = {}) {
      projectKey = preferredProjectKey ?? projectKey;
      clear();
      say(TOOLBOX_TEXT.loading);
      if (!dialog.open) dialog.showModal();
      const loaded = await control.loadToolbox();
      if (!loaded || loaded.isCollectorOutdated) {
        say(loaded ? TOOLBOX_TEXT.outdatedCollector : TOOLBOX_TEXT.failed, { isError: true });
        return;
      }
      toolbox = loaded;
      if (pluginName !== null) {
        chosen = { ...chosen, origin: "plugin" };
        search.value = pluginName;
      }
      render();
    },
  };
}
