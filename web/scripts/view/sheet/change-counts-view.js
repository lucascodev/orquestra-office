import { CHANGES_TEXT } from "../../data/text/pt-br/changes.js";
import { countPhrase } from "../../domain/text/count-phrase.js";

// Seen as "+12 −3", heard in words.
export function renderChangeCounts({ added, removed }) {
  const spoken = [countPhrase(CHANGES_TEXT.added, added), countPhrase(CHANGES_TEXT.removed, removed)].join(", ");
  return `<span class="change-counts"><span aria-hidden="true"><b class="add">+${added}</b> <b class="del">−${removed}</b></span><span class="sr-only">${spoken}</span></span>`;
}
