import { CONNECTION_TEXT } from "../../data/text/pt-br/connection.js";
import { ownValueOf } from "../../domain/shared/own-value.js";
import { esc } from "../shared/escape-html.js";

const TONES = { connecting: "pending", live: "live", offline: "off", unpaired: "off", demo: "demo" };
const UNKNOWN = "connecting";

export function renderConnection(mode) {
  const tone = ownValueOf(TONES, mode) ?? TONES[UNKNOWN];
  const { text, detail } = ownValueOf(CONNECTION_TEXT, mode) ?? CONNECTION_TEXT[UNKNOWN];
  const explained = detail ? `<span class="sr-only">. ${esc(detail)}</span>` : "";
  return `<i class="hq-dot" data-tone="${esc(tone)}" aria-hidden="true"></i><span title="${esc(detail ?? text)}">${esc(text)}</span>${explained}`;
}
