import { PLUGINS_TEXT } from "../data/text/pt-br/plugins.js";
import { installedShelf } from "../domain/plugins/plugin-shelves.js";
import { renderAvailablePlugins, renderInstalledPlugins } from "../view/office/plugins-view.js";

const SEARCH_DELAY_MS = 300;

const nameOf = (pluginId) => pluginId.slice(0, pluginId.lastIndexOf("@"));

/**
 * The plugins screen: what is installed, with a switch and what each one brings, beside a search over the user's marketplaces
 * with Install. Everything goes through the runner, which runs Claude Code's own plugin commands; without it there is
 * nothing to show. What a plugin brings comes from the collector, and the screen works without that part.
 */
export function createPluginsDialog({ dialog, control, announce, onSeeContents }) {
  const part = (name) => dialog.querySelector(`[data-plugins="${name}"]`);
  const [installed, available] = [part("installed"), part("available")];
  const search = dialog.querySelector("[data-plugins-search]");
  const status = dialog.querySelector("[data-plugins-status]");
  let toolbox = null;
  let searchTimer = null;
  let lastAsked = 0;

  function say(message, { isError = false } = {}) {
    status.textContent = message;
    status.classList.toggle("is-error", isError);
    if (message) announce(message);
  }

  // A search typed while another one runs may be answered first; only the last one asked is shown.
  async function refresh() {
    lastAsked += 1;
    const asked = lastAsked;
    const query = search.value.trim();
    const overview = await control.listPlugins(query);
    if (asked !== lastAsked) return false;
    if (!overview) {
      installed.innerHTML = "";
      available.innerHTML = "";
      say(PLUGINS_TEXT.runnerOff, { isError: true });
      return false;
    }
    installed.innerHTML = renderInstalledPlugins(installedShelf(overview.installed, toolbox));
    available.innerHTML = renderAvailablePlugins(overview.available, { isSearch: query !== "" });
    return true;
  }

  async function change(button, work, doneMessage) {
    button.disabled = true;
    button.setAttribute("aria-busy", "true");
    const outcome = await work();
    button.disabled = false;
    button.removeAttribute("aria-busy");
    if (!outcome.isDone) {
      say(outcome.error, { isError: true });
      return false;
    }
    say(doneMessage);
    await refresh();
    return true;
  }

  async function install(button) {
    const { pluginInstall: pluginId } = button.dataset;
    button.textContent = PLUGINS_TEXT.installing;
    const isDone = await change(button, () => control.installPlugin(pluginId), PLUGINS_TEXT.installedNow(nameOf(pluginId)));
    if (!isDone) button.textContent = PLUGINS_TEXT.install;
  }

  // Drawing the list again replaces the switch just used, which would leave the keyboard nowhere.
  async function toggle(button) {
    const { pluginToggle: pluginId } = button.dataset;
    const isTurningOn = button.getAttribute("aria-checked") !== "true";
    const message = isTurningOn ? PLUGINS_TEXT.turnedOn : PLUGINS_TEXT.turnedOff;
    await change(button, () => control.setPluginEnabled(pluginId, isTurningOn), message(nameOf(pluginId)));
    [...installed.querySelectorAll("[data-plugin-toggle]")].find((candidate) => candidate.dataset.pluginToggle === pluginId)?.focus();
  }

  dialog.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    if (button.dataset.pluginInstall) install(button);
    else if (button.dataset.pluginToggle) toggle(button);
    else if (button.dataset.pluginContents) onSeeContents(button.dataset.pluginContents);
    else if (button.dataset.pluginsClose !== undefined) dialog.close();
  });

  search.addEventListener("input", () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(async () => {
      say(PLUGINS_TEXT.searching);
      if (await refresh()) say("");
    }, SEARCH_DELAY_MS);
  });

  dialog.querySelector("[data-plugins-marketplace]").addEventListener("submit", async (event) => {
    event.preventDefault();
    const field = event.target.querySelector("input");
    const isDone = await change(event.target.querySelector("button"), () => control.addMarketplace(field.value.trim()), PLUGINS_TEXT.marketplaceAdded);
    if (isDone) field.value = "";
  });

  return {
    async show() {
      search.value = "";
      say(PLUGINS_TEXT.loading);
      if (!dialog.open) dialog.showModal();
      const loaded = await control.loadToolbox().catch(() => null);
      toolbox = loaded?.isCollectorOutdated ? null : loaded;
      if (await refresh()) say("");
    },
  };
}
