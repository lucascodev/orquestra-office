import { clip } from "../../../collector/src/shared/text/clip.js";

// The office's own plugin, from the marketplace this repository is. Installed, it reaches every session by itself.
export const OFFICE_PLUGIN_ID = "orquestra-office@orquestra-office";

// Each part starts with a letter, a digit or an underscore, so no value reaches Claude Code's command line looking like one
// of its options, and no repository reads as a path such as ../mine. A GitHub owner has letters, digits and dashes only.
const PLUGIN_ID = /^\w[\w.-]{0,99}@\w[\w.-]{0,99}$/;
const GITHUB_REPO = /^[A-Za-z0-9][A-Za-z0-9-]{0,38}\/\w[\w.-]{0,99}$/;
const DESCRIPTION_LIMIT = 300;
const SEARCH_LIMIT = 40;
const WORD = /[\p{L}\p{N}_-]+/gu;

export const isPluginId = (value) => typeof value === "string" && PLUGIN_ID.test(value);

/** A marketplace the office may add: a GitHub repository as owner/repo, or an https address. Nothing on this disk. */
export function isMarketplaceSource(value) {
  if (typeof value !== "string" || value.length > 300) return false;
  if (GITHUB_REPO.test(value)) return true;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password;
  } catch {
    return false;
  }
}

/** What the page shows of an installed plugin, from `claude plugin list --json`. */
export function installedPluginOf(entry) {
  if (!isPluginId(entry?.id)) return null;
  return { id: entry.id, version: typeof entry.version === "string" ? entry.version : "", scope: String(entry.scope ?? ""), isEnabled: entry.enabled === true };
}

/** What the page shows of a plugin it could install, from `claude plugin list --json --available`. */
export function availablePluginOf(entry, installedIds) {
  if (!isPluginId(entry?.pluginId)) return null;
  return {
    id: entry.pluginId,
    name: String(entry.name ?? entry.pluginId),
    description: clip(typeof entry.description === "string" ? entry.description : "", DESCRIPTION_LIMIT),
    marketplace: String(entry.marketplaceName ?? ""),
    installCount: Number.isFinite(entry.installCount) ? entry.installCount : 0,
    isInstalled: installedIds.has(entry.pluginId),
  };
}

/** The plugins that match the words asked, the most installed first; with no words, the most installed of all. */
export function searchPlugins(plugins, query, limit = SEARCH_LIMIT) {
  const words = (String(query ?? "").toLocaleLowerCase().match(WORD) ?? []);
  const matches = (plugin) => words.every((word) => `${plugin.name} ${plugin.description} ${plugin.marketplace}`.toLocaleLowerCase().includes(word));
  return plugins.filter(matches).sort((a, b) => b.installCount - a.installCount).slice(0, limit);
}

/** The office's plugin goes in by --plugin-dir only when it is not installed: loading it twice would run its tools twice. */
export const officePluginArgsFor = ({ installedIds, pluginDir }) => (installedIds.has(OFFICE_PLUGIN_ID) || !pluginDir ? [] : ["--plugin-dir", pluginDir]);
