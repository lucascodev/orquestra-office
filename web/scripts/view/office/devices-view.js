import { DEVICES_TEXT as TEXT } from "../../data/text/pt-br/devices.js";
import { fillPhrase } from "../../domain/text/fill-phrase.js";
import { esc } from "../shared/escape-html.js";
import { ago } from "../shared/format.js";

function deviceRow(device) {
  const revokeLabel = device.isCurrent ? TEXT.leave : TEXT.revoke;
  return `<li class="device">
    <div class="device-id">
      <span class="device-name"><b>${esc(device.label || TEXT.unknownBrowser)}</b>${device.isCurrent ? ` <span class="badge">${esc(TEXT.current)}</span>` : ""}</span>
      <span class="muted mono">${esc(device.host)} · ${esc(fillPhrase(TEXT.used, { when: ago(device.lastSeenAt) }))}</span>
    </div>
    <button class="btn btn-sm btn-secondary" type="button" data-revoke="${esc(device.id)}"${device.isCurrent ? " data-is-current" : ""}>${esc(revokeLabel)}</button>
  </li>`;
}

export function renderDevices(devices) {
  if (devices === null) return `<p class="pending-error" role="alert">${esc(TEXT.loadFailed)}</p>`;
  return `<ul class="devices">${devices.map(deviceRow).join("")}</ul>`;
}
