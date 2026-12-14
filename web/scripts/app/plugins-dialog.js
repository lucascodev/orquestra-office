import { PLUGINS_TEXT } from "../data/text/pt-br/plugins.js";
import { renderAvailablePlugins, renderInstalledPlugins, renderOfficePlugin, renderUserSkills } from "../view/office/plugins-view.js";

const SEARCH_DELAY_MS = 300;

/**
 * The plugins screen: what the office's plugin brings, what is installed, a search over the user's marketplaces with
 * Install, adding a marketplace, and the user's own skills. Everything goes through the runner, which runs Claude Code's
 * own plugin commands; without the runner there is nothing to show.
 */
export function createPluginsDialog({ dialog, control, announce }) {
  const part = (name) => dialog.querySelector(`[data-plugins="${name}"]`);
  const search = dialog.querySelector("[data-plugins-search]");
  const status = dialog.querySelector("[data-plugins-status]");
  let searchTimer = null;

  function say(message, { isError = false } = {}) {
    status.textContent = message;
    status.classList.toggle("is-error", isError);
    status.hidden = !message;
    if (message) announce(message);
  }

  async function refresh() {
    const overview = await control.listPlugins(search.value.trim());
    if (!overview) {
      ["office", "installed", "available", "skills"].forEach((name) => { part(name).innerHTML = ""; });
      return say(PLUGINS_TEXT.runnerOff, { isError: true });
    }
    part("office").innerHTML = renderOfficePlugin(overview.office);
    part("installed").innerHTML = renderInstalledPlugins(overview.installed);
    part("available").innerHTML = renderAvailablePlugins(overview.available);
    part("skills").innerHTML = renderUserSkills(overview.skills);
    return undefined;
  }

  async function change(button, work, busyLabel = button.textContent) {
    const label = button.textContent;
    button.disabled = true;
    button.textContent = busyLabel;
    const outcome = await work();
    button.disabled = false;
    button.textContent = label;
    if (!outcome.isDone) return say(outcome.error, { isError: true });
    say(PLUGINS_TEXT.done);
    return refresh();
  }

  dialog.addEventListener("click", (event) => {
    const install = event.target.closest("[data-plugin-install]");
    if (install) return change(install, () => control.installPlugin(install.dataset.pluginInstall), PLUGINS_TEXT.installing);
    const toggle = event.target.closest("[data-plugin-toggle]");
    if (toggle) return change(toggle, () => control.setPluginEnabled(toggle.dataset.pluginToggle, toggle.dataset.turnOn === "true"));
    if (event.target.closest("[data-plugins-close]")) dialog.close();
    return undefined;
  });

  search.addEventListener("input", () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(refresh, SEARCH_DELAY_MS);
  });

  dialog.querySelector("[data-plugins-marketplace]").addEventListener("submit", (event) => {
    event.preventDefault();
    const field = event.target.querySelector("input");
    const button = event.target.querySelector("button");
    change(button, () => control.addMarketplace(field.value.trim())).then(() => { field.value = ""; });
  });

  return {
    async show() {
      say(PLUGINS_TEXT.loading);
      if (!dialog.open) dialog.showModal();
      await refresh();
      if (status.textContent === PLUGINS_TEXT.loading) say("");
    },
  };
}
