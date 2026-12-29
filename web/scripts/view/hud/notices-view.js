import { NOTICES_TEXT } from "../../data/text/pt-br/notices.js";
import { esc } from "../shared/escape-html.js";

const checked = (isOn) => (isOn ? " checked" : "");

const kindSwitch = ({ kind, isOn }) => `<label class="shortcuts-switch"><input type="checkbox" data-notice-kind="${esc(kind)}"${checked(isOn)}> ${esc(NOTICES_TEXT.kinds[kind].label)}</label>`;

function channelSwitch({ channel, label, note, isOn, isAvailable = true }) {
  const noteId = `notice-${channel}-note`;
  return `<div class="notice-channel"><label class="shortcuts-switch"><input type="checkbox" data-notice-channel="${channel}" aria-describedby="${noteId}"${checked(isOn)}${isAvailable ? "" : " disabled"}> ${esc(label)}</label>
    <p class="hq-muted" id="${noteId}">${esc(note)}</p></div>`;
}

/** What the notices dialog shows: the kinds, the channels and what the browser allows on this address. */
export function renderNoticeSettings({ kinds, permission, isSystemOn, isSoundOn }) {
  const text = NOTICES_TEXT;
  return `<p>${esc(text.intro)}</p>
    <section><h3 class="hq-heading">${esc(text.kindsTitle)}</h3>${kinds.map(kindSwitch).join("")}</section>
    <section><h3 class="hq-heading">${esc(text.channelsTitle)}</h3>
      ${channelSwitch({ channel: "system", label: text.system, note: text.systemNotes[permission], isOn: isSystemOn, isAvailable: permission === "default" || permission === "granted" })}
      ${channelSwitch({ channel: "sound", label: text.sound, note: text.soundNote, isOn: isSoundOn })}
    </section>
    <p class="hq-muted">${esc(text.limit)}</p>`;
}
