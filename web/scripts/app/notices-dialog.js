import { NOTICES_TEXT } from "../data/text/pt-br/notices.js";
import { NOTICE_KINDS } from "../domain/notices/office-notices.js";
import { playChime } from "../infra/chime.js";
import { readPreference, writePreference } from "../infra/local-preferences.js";
import { askNotificationPermission, notificationPermission } from "../infra/system-notifications.js";
import { renderNoticeSettings } from "../view/hud/notices-view.js";

const KIND_OFF_PREFIX = "office.notices.off.";
const SYSTEM_OFF_KEY = "office.notices.systemOff";
const SOUND_ON_KEY = "office.notices.soundOn";
const YES = "1";

const isSet = (key) => readPreference(key) === YES;
const setTo = (key, isOn) => writePreference(key, isOn ? YES : null);

/** Which notices the person wants on this browser and how: every kind by default, the sound only when turned on. */
export function createNoticesDialog({ dialog }) {
  const body = dialog.querySelector("[data-notices-body]");
  dialog.querySelector(".dialog-title").textContent = NOTICES_TEXT.title;
  const closeButton = dialog.querySelector("[data-notices-close]");
  closeButton.textContent = NOTICES_TEXT.close;

  const isWanted = (kind) => !isSet(`${KIND_OFF_PREFIX}${kind}`);
  const isSystemOn = () => notificationPermission() === "granted" && !isSet(SYSTEM_OFF_KEY);
  const isSoundOn = () => isSet(SOUND_ON_KEY);

  function render() {
    body.innerHTML = renderNoticeSettings({
      kinds: NOTICE_KINDS.map((kind) => ({ kind, isOn: isWanted(kind) })),
      permission: notificationPermission(), isSystemOn: isSystemOn(), isSoundOn: isSoundOn(),
    });
  }

  const channels = {
    async system(isOn) {
      setTo(SYSTEM_OFF_KEY, !isOn);
      if (isOn) await askNotificationPermission();
      render();
      body.querySelector('[data-notice-channel="system"]').focus();
    },
    async sound(isOn) {
      setTo(SOUND_ON_KEY, isOn);
      if (isOn) await playChime();
    },
  };

  body.addEventListener("change", ({ target }) => {
    if (target.dataset.noticeKind) setTo(`${KIND_OFF_PREFIX}${target.dataset.noticeKind}`, !target.checked);
    if (target.dataset.noticeChannel) channels[target.dataset.noticeChannel](target.checked);
  });
  closeButton.addEventListener("click", () => dialog.close());

  function show() {
    if (dialog.open) return;
    render();
    dialog.showModal();
  }

  return { show, isWanted, isSystemOn, isSoundOn };
}
