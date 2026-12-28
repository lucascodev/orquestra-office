import { SECURITY_TEXT } from "../../data/text/pt-br/devices.js";
import { fillHtml } from "../shared/fill-html.js";

const INSTALL_COMMAND = "node hooks/install-claude-hooks.mjs";
const CODEX_COMMAND = "node hooks/install-codex-notify.mjs";
const code = (command) => `<code class="mono">${command}</code>`;
const COMMANDS = { command: code(INSTALL_COMMAND), codexCommand: code(CODEX_COMMAND) };

const noticeOf = (phrase) => `<p class="notice" role="status">${fillHtml(phrase, COMMANDS)}</p>`;

export function renderSecurityNotice(security) {
  if (security?.isSecretMissing) return noticeOf(SECURITY_TEXT.secretMissing);
  return security?.legacyHooksSeenAt ? noticeOf(SECURITY_TEXT.legacyHooks) : "";
}
