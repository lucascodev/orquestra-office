import { ownValueOf } from "../domain/shared/own-value.js";
import { createCommandPalette } from "./command-palette.js";

const APPLE_PLATFORM = /mac|iphone|ipad/i;
const APPLE_SEARCH_KEYS = "⌘ K";

const isApplePlatform = () => APPLE_PLATFORM.test(navigator.userAgentData?.platform ?? navigator.platform ?? "");

/**
 * The search of the page: an agent opens in the drawer with the camera following it, a room is framed as from the list and an
 * action, found by its id in actions, does its thing.
 */
export function createPageSearch({ hud, entriesNow, onAgent, onRoom, actions }) {
  const choices = {
    agent: ({ id }, opener) => onAgent(id, opener),
    room: ({ id, room }) => onRoom({ kind: room === "project" ? "project" : "area", id }),
    action: ({ id }) => ownValueOf(actions, id)?.(),
  };

  const palette = createCommandPalette({
    dialog: hud.querySelector('[data-slot="search"]'),
    entries: entriesNow,
    onChoose: (choice, opener) => ownValueOf(choices, choice.kind)?.(choice, opener),
  });

  hud.querySelector("[data-open-search]").addEventListener("click", palette.open);
  if (isApplePlatform()) hud.querySelector("[data-search-keys]").textContent = APPLE_SEARCH_KEYS;

  return palette;
}
