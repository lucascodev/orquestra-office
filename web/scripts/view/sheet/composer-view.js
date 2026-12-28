import { ATTACHMENT_EXTENSIONS } from "../../data/attachment-types.js";
import { EFFORT_LEVELS, OPTION_ROUTE, PERMISSION_MODES, SESSION_MODELS, SESSION_OPTION } from "../../data/session-options.js";
import { COMPOSER_TEXT } from "../../data/text/composer.js";
import { SESSION_OPTION_TEXT } from "../../data/text/session-options.js";
import { fillPhrase } from "../../domain/text/fill-phrase.js";
import { esc } from "../shared/escape-html.js";
import { icon } from "../shared/icons.js";

const ACCEPT = ATTACHMENT_EXTENSIONS.map((extension) => `.${extension}`).join(",");
const VALUES_OF_OPTION = { [SESSION_OPTION.MODEL]: SESSION_MODELS, [SESSION_OPTION.MODE]: PERMISSION_MODES, [SESSION_OPTION.EFFORT]: EFFORT_LEVELS };

// A session the office opened switches model and mode through the runner; one with the mod switches model and effort by
// slash command; any other only takes messages at the end of its turn, so it gets no picker.
function renderOptionPicker(option, current, route) {
  const text = SESSION_OPTION_TEXT[option];
  const choices = VALUES_OF_OPTION[option].map((value) => `<option value="${value}"${value === current ? " selected" : ""}>${esc(text.values[value])}</option>`);
  const unchanged = current ? "" : `<option value="" selected disabled>${esc(text.unchanged)}</option>`;
  return `<select class="composer-select" data-session-option="${option}" data-route="${route}" aria-label="${esc(text.label)}" title="${esc(text.label)}">${unchanged}${choices.join("")}</select>`;
}

// The message box of the sheet, laid out like Claude Code's own: the text on top, attach on the left and send on the right.
function renderPickers(sessionOptions, hasMod) {
  if (sessionOptions) return [SESSION_OPTION.MODEL, SESSION_OPTION.MODE].map((option) => renderOptionPicker(option, sessionOptions[option], OPTION_ROUTE.RUNNER)).join("");
  if (hasMod) return [SESSION_OPTION.MODEL, SESSION_OPTION.EFFORT].map((option) => renderOptionPicker(option, null, OPTION_ROUTE.COMMAND)).join("");
  return "";
}

export function renderComposer({ agentName, hint, sessionOptions = null, hasMod = false }) {
  const placeholder = fillPhrase(COMPOSER_TEXT.placeholder, { name: agentName });
  return `<form class="composer">
    <label class="sr-only" for="agent-message">${esc(placeholder)}</label>
    <div class="composer-box" data-drop-zone>
      <ul class="composer-attachments" data-slot="attachments" aria-label="${COMPOSER_TEXT.attachments}" hidden></ul>
      <textarea class="composer-input" id="agent-message" name="message" rows="2" maxlength="4000" placeholder="${esc(placeholder)}…"></textarea>
      <div class="composer-tools">
        <button type="button" class="icon-btn composer-attach" data-attach aria-label="${COMPOSER_TEXT.attach}" title="${COMPOSER_TEXT.attach}">${icon("plus")}</button>
        <input type="file" data-attach-input multiple accept="${ACCEPT}" hidden>
        ${renderPickers(sessionOptions, hasMod)}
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
