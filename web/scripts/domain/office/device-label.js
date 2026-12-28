import { DEVICES_TEXT } from "../../data/text/pt-br/devices.js";
import { fillPhrase } from "../text/fill-phrase.js";

// Order matters: Edge and Chrome on Android also say Safari, and every iPhone browser says Mac OS X.
const BROWSERS = [[/\bEdg\//, "Edge"], [/\bFirefox\//, "Firefox"], [/\bChrome\//, "Chrome"], [/\bSafari\//, "Safari"]];
const SYSTEMS = [[/\biPhone\b/, "iPhone"], [/\biPad\b/, "iPad"], [/\bAndroid\b/, "Android"], [/\bWindows\b/, "Windows"], [/\bMac OS X\b/, "macOS"], [/\bLinux\b/, "Linux"]];

const firstMatch = (text, candidates) => candidates.find(([pattern]) => pattern.test(text))?.[1] ?? null;

export function deviceLabelOf(userAgent) {
  const text = String(userAgent ?? "");
  const browser = firstMatch(text, BROWSERS) ?? DEVICES_TEXT.unknownBrowser;
  const system = firstMatch(text, SYSTEMS);
  return system ? fillPhrase(DEVICES_TEXT.deviceLabel, { browser, system }) : browser;
}
