import { DEVICES_TEXT } from "../../data/text/pt-br/devices.js";
import { phoneLinkOf } from "../../domain/office/phone-link.js";
import { fillPhrase } from "../../domain/text/fill-phrase.js";
import { esc } from "../shared/escape-html.js";
import { fillHtml } from "../shared/fill-html.js";
import { clockTime } from "../shared/format.js";
import { qrSvg } from "../shared/qr-svg.js";

const OPEN_COMMAND = "node hooks/open-office.mjs";
const INSTALL_COMMAND = "node hooks/install-claude-hooks.mjs";

const { unpaired: UNPAIRED, code: CODE } = DEVICES_TEXT;
const RESTART_COMMAND = "docker compose restart office";
const command = (text) => `<code class="mono">${text}</code>`;

const secretMissingNote = () => `<p>${fillHtml(UNPAIRED.secretMissing, { command: command(INSTALL_COMMAND), restart: command(RESTART_COMMAND) })}</p>`;

const onThisMachine = () => `<p>${esc(UNPAIRED.runHere)}</p>
    <pre class="command mono">${OPEN_COMMAND}</pre>
    <p class="muted">${esc(UNPAIRED.otherBrowser)}</p>`;

const onAnotherDevice = () => `<p>${fillHtml(UNPAIRED.otherDevice, { devices: `<b>${esc(UNPAIRED.devices)}</b>`, pair: `<b>${esc(UNPAIRED.pair)}</b>` })}</p>`;

export function renderUnpaired({ isOnThisMachine, isSecretMissing }) {
  return `<div class="empty-state pairing-needed">
    <h2>${esc(UNPAIRED.title)}</h2>
    ${isSecretMissing ? secretMissingNote() : ""}
    ${isOnThisMachine ? onThisMachine() : onAnotherDevice()}
  </div>`;
}

export function renderPairingCode(issued) {
  const link = issued ? phoneLinkOf(issued.urls ?? []) : null;
  if (!link) return `<p class="pending-error" role="alert">${esc(CODE.failed)}</p>`;
  return `<div class="pairing-code">
    ${qrSvg(link, { label: CODE.qr })}
    <p>${esc(CODE.instructions)}</p>
    <p class="pairing-link mono">${esc(link)}</p>
    <p class="muted">${esc(fillPhrase(CODE.validity, { time: clockTime(issued.expiresAt) }))}</p>
  </div>`;
}
