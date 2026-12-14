import { ATTACHMENT_EXTENSIONS } from "../../data/attachment-types.js";
import { COMPOSER_TEXT } from "../../data/text/pt-br/composer.js";
import { fillPhrase } from "../../domain/text/fill-phrase.js";
import { esc } from "../shared/escape-html.js";
import { icon } from "../shared/icons.js";

const ACCEPT = ATTACHMENT_EXTENSIONS.map((extension) => `.${extension}`).join(",");

// The message box of the sheet, laid out like Claude Code's own: the text on top, attach on the left and send on the right.
export function renderComposer({ agentName, hint }) {
  const placeholder = fillPhrase(COMPOSER_TEXT.placeholder, { name: agentName });
  return `<form class="composer">
    <label class="sr-only" for="agent-message">${esc(placeholder)}</label>
    <div class="composer-box" data-drop-zone>
      <ul class="composer-attachments" data-slot="attachments" aria-label="Anexos" hidden></ul>
      <textarea class="composer-input" id="agent-message" name="message" rows="2" maxlength="4000" placeholder="${esc(placeholder)}…"></textarea>
      <div class="composer-tools">
        <button type="button" class="icon-btn composer-attach" data-attach aria-label="${COMPOSER_TEXT.attach}" title="${COMPOSER_TEXT.attach}">${icon("plus")}</button>
        <input type="file" data-attach-input multiple accept="${ACCEPT}" hidden>
        <span class="composer-hint">${esc(hint)}</span>
        <button class="composer-send" type="submit" aria-label="${COMPOSER_TEXT.send}" title="${COMPOSER_TEXT.send}">${icon("send")}</button>
      </div>
    </div>
    <p class="composer-status" role="status"></p>
  </form>`;
}

function chipOf(item, index) {
  const label = fillPhrase(COMPOSER_TEXT.remove, { name: item.name });
  const preview = item.previewUrl ? `<img src="${esc(item.previewUrl)}" alt="">` : `<span class="chip-file" aria-hidden="true">${icon("file")}</span>`;
  return `<li class="composer-chip">${preview}<span class="chip-name">${esc(item.name)}</span>
    <button type="button" class="chip-remove" data-remove-attachment="${index}" aria-label="${esc(label)}" title="${esc(label)}">${icon("close")}</button></li>`;
}

export const renderAttachmentChips = (items) => items.map(chipOf).join("");
