import { PAGE_SHORTCUTS } from "../../data/shortcuts.js";
import { ownValueOf } from "../shared/own-value.js";

// None of them decides anything: P only takes the person to the request, where A and N already work.
export function pageShortcutFor({ key, hasModifier, isTyping, isDialogOpen }) {
  if (hasModifier || isTyping || isDialogOpen || typeof key !== "string") return null;
  return ownValueOf(PAGE_SHORTCUTS, key.toLowerCase()) ?? null;
}

// Who F and T are about: the agent under the mouse, or the one whose sheet is open, or the one the camera follows.
export const shortcutTarget = ({ peekedKey, openKey, followedKey }) => peekedKey ?? openKey ?? followedKey ?? null;
