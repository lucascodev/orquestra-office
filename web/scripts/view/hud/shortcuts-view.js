import { SHORTCUT_TEXT } from "../../data/text/pt-br/shortcuts.js";
import { esc } from "../shared/escape-html.js";

const keyRow = ([keys, meaning]) => `<div><dt>${keys.map((key) => `<kbd>${esc(key)}</kbd>`).join(" ")}</dt><dd>${esc(meaning)}</dd></div>`;

export const renderShortcuts = () => SHORTCUT_TEXT.groups
  .map(({ title, keys }) => `<section><h3 class="hq-heading">${esc(title)}</h3><dl class="shortcut-list">${keys.map(keyRow).join("")}</dl></section>`)
  .join("");
