import {
  OFFICE_PLUGIN_ID, availablePluginOf, installedPluginOf, isMarketplaceSource, isPluginId, officePluginArgsFor, searchPlugins,
} from "./plugin-rules.js";

// Listing every marketplace's plugins takes seconds; the list changes only when a marketplace does.
const CATALOG_TTL_MS = 10 * 60_000;

export const PLUGIN_OUTCOME = Object.freeze({ DONE: "done", INVALID: "invalid", UNKNOWN: "unknown", FAILED: "failed" });

/**
 * The plugins the page can see and change: the installed ones, a search over what the user's marketplaces offer, and the
 * user's own skills. Only a plugin the catalog lists can be installed, and changes run one at a time.
 */
export function createPluginCatalog({ cli, pluginDir = "", userSkills = () => [], now = Date.now }) {
  let installed = [];
  let installedIds = new Set();
  let catalog = null;
  let catalogAt = 0;
  let changing = Promise.resolve();

  async function refreshInstalled() {
    const list = await cli.installed();
    installed = (Array.isArray(list) ? list : []).map(installedPluginOf).filter(Boolean);
    installedIds = new Set(installed.map((plugin) => plugin.id));
  }

  async function catalogEntries() {
    if (catalog && now() - catalogAt < CATALOG_TTL_MS) return catalog;
    const answer = await cli.catalog();
    catalog = Array.isArray(answer?.available) ? answer.available : [];
    catalogAt = now();
    return catalog;
  }

  // A failed command is reported, never thrown at the page; the next change waits for this one either way.
  function change(work) {
    const result = changing.then(work).then(
      (outcome) => outcome ?? { outcome: PLUGIN_OUTCOME.DONE },
      (error) => ({ outcome: PLUGIN_OUTCOME.FAILED, error: error.message }),
    );
    changing = result;
    return result;
  }

  return {
    refresh: refreshInstalled,
    officePluginArgs: () => officePluginArgsFor({ installedIds, pluginDir }),

    async overview(query) {
      await refreshInstalled();
      const available = (await catalogEntries()).map((entry) => availablePluginOf(entry, installedIds)).filter(Boolean);
      return { installed, available: searchPlugins(available, query), skills: userSkills(), office: { isInstalled: installedIds.has(OFFICE_PLUGIN_ID) } };
    },

    install: (pluginId) => change(async () => {
      if (!isPluginId(pluginId)) return { outcome: PLUGIN_OUTCOME.INVALID };
      if (!(await catalogEntries()).some((entry) => entry?.pluginId === pluginId)) return { outcome: PLUGIN_OUTCOME.UNKNOWN };
      await cli.install(pluginId);
      await refreshInstalled();
      return null;
    }),

    setEnabled: (pluginId, isEnabled) => change(async () => {
      if (!isPluginId(pluginId)) return { outcome: PLUGIN_OUTCOME.INVALID };
      await refreshInstalled();
      if (!installedIds.has(pluginId)) return { outcome: PLUGIN_OUTCOME.UNKNOWN };
      await cli.setEnabled(pluginId, isEnabled);
      await refreshInstalled();
      return null;
    }),

    addMarketplace: (source) => change(async () => {
      if (!isMarketplaceSource(source)) return { outcome: PLUGIN_OUTCOME.INVALID };
      await cli.addMarketplace(source);
      catalog = null;
      return null;
    }),
  };
}
