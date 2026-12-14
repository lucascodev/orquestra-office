// The office's mod ships in this repository, which serves as its own plugin marketplace.
export const MOD_MARKETPLACE = "orquestra-office";
export const MOD_PLUGIN = `orquestra-office@${MOD_MARKETPLACE}`;
const USER_SCOPE = ["--scope", "user"];

/**
 * The claude commands that install or remove the mod, in order. A marketplace added before is refreshed instead of added
 * again, so running the installer twice picks up a newer mod.
 */
export function claudeModCommands({ repoRoot, isRemoving, isMarketplaceKnown }) {
  if (isRemoving) return [["plugin", "uninstall", MOD_PLUGIN], ["plugin", "marketplace", "remove", MOD_MARKETPLACE]];
  const marketplace = isMarketplaceKnown ? ["plugin", "marketplace", "update", MOD_MARKETPLACE] : ["plugin", "marketplace", "add", repoRoot, ...USER_SCOPE];
  return [marketplace, ["plugin", "install", MOD_PLUGIN, ...USER_SCOPE]];
}

function marketplacesOf(listOutput) {
  try {
    const parsed = JSON.parse(String(listOutput ?? ""));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    // An answer that is not the JSON list means no marketplace can be told apart: adding it again is the safe side.
    return [];
  }
}

// `claude plugin marketplace list --json` answers with the list of marketplaces this user has added.
export const isMarketplaceListed = (listOutput) => marketplacesOf(listOutput).some((marketplace) => marketplace?.name === MOD_MARKETPLACE);
