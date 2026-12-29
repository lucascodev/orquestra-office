import { CAMERA_TEXT as TEXT } from "../../data/text/camera.js";
import { MINIMAP_SIZE } from "../../domain/headquarters/minimap-shapes.js";
import { fillPhrase } from "../../domain/text/fill-phrase.js";
import { esc } from "../shared/escape-html.js";

const button = (action, label, key, mark, extra = "") => `<button class="hq-camera-button" type="button" data-camera="${action}"${extra} aria-label="${esc(label)}" title="${esc(label)} (${key})">${mark}</button>`;

// The minimap is only for the mouse and touch: the room list is its keyboard and screen reader equivalent.
export function renderCameraControls() {
  return `<canvas class="hq-minimap" width="${MINIMAP_SIZE.width}" height="${MINIMAP_SIZE.height}" aria-hidden="true" title="${esc(TEXT.minimapHint)}" data-minimap></canvas>
    <div class="hq-camera-buttons">
      ${button("in", TEXT.closer, "+", "+")}
      ${button("out", TEXT.farther, "-", "−")}
      ${button("whole", TEXT.whole, "0", "⤢")}
      ${button("shortcuts", TEXT.shortcuts, "?", "?", ' aria-haspopup="dialog"')}
      <button class="hq-camera-button hq-language" type="button" lang="${TEXT.switchLanguageTag}" data-switch-language aria-label="${esc(TEXT.switchLanguage)}" title="${esc(TEXT.switchLanguage)}">${TEXT.switchLanguageMark}</button>
    </div>
    <div class="hq-following" data-slot="following" hidden></div>`;
}

export function renderFollowing(agentName) {
  return `<span class="hq-following-text">${esc(TEXT.following)} <b>${esc(agentName)}</b></span>
    <button class="btn btn-sm btn-secondary" type="button" data-camera="unfollow">${esc(TEXT.unfollow)}</button>`;
}

export const followingStoppedText = (agentName) => fillPhrase(TEXT.stopped, { name: agentName });
