import { compareNames } from "../text/list-order.js";

export const OFFICE_PLUGIN_ID = "orquestra-office@orquestra-office";
const SEPARATOR = "@";
const UNKNOWN_VERSION = "unknown";

const byName = (a, b) => compareNames(a.name, b.name);
const rankOf = (plugin) => (plugin.id === OFFICE_PLUGIN_ID ? 0 : plugin.isEnabled ? 1 : 2);

function nameAndMarketplace(id) {
  const at = id.lastIndexOf(SEPARATOR);
  return { name: id.slice(0, at), marketplace: id.slice(at + SEPARATOR.length) };
}

function broughtBy(toolbox) {
  const ofPlugins = (toolbox?.shared?.items ?? []).filter(({ origin }) => origin === "plugin");
  return new Map([...Map.groupBy(ofPlugins, ({ from }) => from)].map(([name, items]) => [name, {
    agent: items.filter(({ kind }) => kind === "agent").length, skill: items.filter(({ kind }) => kind === "skill").length,
  }]));
}

// The office's own plugin first, then the ones turned on. What each brings comes from the last session's list, which has
// nothing for a plugin turned off or installed since.
export function installedShelf(installed, toolbox) {
  const brought = broughtBy(toolbox);
  return installed
    .map((plugin) => ({ ...plugin, ...nameAndMarketplace(plugin.id), version: plugin.version === UNKNOWN_VERSION ? "" : plugin.version }))
    .map((plugin) => ({ ...plugin, isOffice: plugin.id === OFFICE_PLUGIN_ID, brings: brought.get(plugin.name) ?? null }))
    .sort((a, b) => rankOf(a) - rankOf(b) || byName(a, b));
}
