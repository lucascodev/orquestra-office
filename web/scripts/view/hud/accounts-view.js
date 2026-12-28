import { ACCOUNTS_TEXT } from "../../data/text/pt-br/accounts.js";
import { ownValueOf } from "../../domain/shared/own-value.js";
import { fillPhrase } from "../../domain/text/fill-phrase.js";
import { esc } from "../shared/escape-html.js";
import { resetTime } from "../shared/format.js";

function meterOf(account, usage) {
  const names = ownValueOf(ACCOUNTS_TEXT.windows, usage.id);
  if (!names) return "";
  const reset = resetTime(usage.resetsAt);
  const valueText = fillPhrase(reset ? ACCOUNTS_TEXT.usedUntil : ACCOUNTS_TEXT.used, { percent: usage.percent, reset });
  return `<span role="meter" aria-label="${esc(account.label)}, ${esc(names.long)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${usage.percent}" aria-valuetext="${esc(valueText)}">${esc(names.short)} <b class="hq-figure${usage.isHigh ? " is-high" : ""}">${usage.percent}%</b></span>`;
}

function accountItem(account) {
  const ring = account.peak
    ? `<span class="hq-ring${account.peak.isHigh ? " is-high" : ""}" style="--used:${account.peak.percent}%" aria-hidden="true"><span>${esc(account.initial)}</span></span>`
    : `<span class="hq-ring" aria-hidden="true"><span>${esc(account.initial)}</span></span>`;
  const meters = account.windows.map((usage) => meterOf(account, usage)).filter(Boolean).join(`<span aria-hidden="true"> · </span>`);
  return `<li class="hq-account">${ring}<span class="hq-account-text"><b>${esc(account.label)}</b><span class="hq-meters">${meters || esc(ACCOUNTS_TEXT.noReading)}</span></span></li>`;
}

export function renderAccounts(accounts) {
  if (accounts.length === 0) return `<p class="hq-empty">${esc(ACCOUNTS_TEXT.noPlanReading)}</p>`;
  return `<ul class="hq-account-list">${accounts.map(accountItem).join("")}</ul>`;
}
