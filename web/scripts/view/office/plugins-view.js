import { PLUGINS_TEXT } from "../../data/text/pt-br/plugins.js";
import { esc } from "../shared/escape-html.js";

function renderOfficeItems() {
  const items = PLUGINS_TEXT.officeItems.map(([name, what]) => `<li><b>${esc(name)}</b> <span class="hq-muted">${esc(what)}</span></li>`).join("");
  return `<details class="plugin-more"><summary>${PLUGINS_TEXT.officeSummary}</summary><ul>${items}</ul></details>`;
}

function renderBrought({ name, brings, isEnabled }) {
  if (!isEnabled) return `<p class="hq-muted">${PLUGINS_TEXT.off}</p>`;
  if (brings === null) return "";
  return `<p class="hq-muted">${PLUGINS_TEXT.brings(brings)} <button type="button" class="text-link" data-plugin-contents="${esc(name)}" aria-label="${esc(PLUGINS_TEXT.seeBroughtBy(name))}">${PLUGINS_TEXT.seeBrought}</button></p>`;
}

function renderInstalled(plugin) {
  const about = [plugin.marketplace, plugin.version && PLUGINS_TEXT.version(plugin.version)].filter(Boolean).join(" · ");
  return `<li class="plugin-row${plugin.isEnabled ? "" : " is-off"}">
      <div class="plugin-head"><b>${esc(plugin.name)}</b>${plugin.isOffice ? ` <span class="badge">${PLUGINS_TEXT.officeMark}</span>` : ""}
        <button type="button" class="switch" role="switch" aria-checked="${plugin.isEnabled}" aria-label="${esc(PLUGINS_TEXT.switchLabel(plugin.name))}" data-plugin-toggle="${esc(plugin.id)}"></button></div>
      <p class="plugin-about">${esc(about)}</p>${renderBrought(plugin)}${plugin.isOffice ? renderOfficeItems() : ""}
    </li>`;
}

export function renderInstalledPlugins(shelf) {
  const missing = shelf.some(({ isOffice }) => isOffice) ? "" : `<p class="plugins-warning">${PLUGINS_TEXT.officeMissing}</p>`;
  if (shelf.length === 0) return `${missing}<p class="hq-muted">${PLUGINS_TEXT.noneInstalled}</p>`;
  return `${missing}<ul class="plugin-list">${shelf.map(renderInstalled).join("")}</ul>`;
}

function renderAvailable(plugin) {
  const action = plugin.isInstalled
    ? `<span class="badge">${PLUGINS_TEXT.installedMark}</span>`
    : `<button type="button" class="btn btn-sm btn-secondary" data-plugin-install="${esc(plugin.id)}" aria-label="${esc(PLUGINS_TEXT.installNamed(plugin.name))}">${PLUGINS_TEXT.install}</button>`;
  return `<li class="plugin-card"><b>${esc(plugin.name)}</b>
      <p class="plugin-description">${esc(plugin.description)}</p>
      <div class="plugin-card-foot"><span class="plugin-about">${esc(plugin.marketplace)}<br>${PLUGINS_TEXT.installs(plugin.installCount)}</span>${action}</div></li>`;
}

export function renderAvailablePlugins(available, { isSearch = false } = {}) {
  if (available.length === 0) return `<p class="hq-muted">${PLUGINS_TEXT.noResults}</p>`;
  return `<p class="hq-muted">${isSearch ? PLUGINS_TEXT.found(available.length) : PLUGINS_TEXT.mostInstalled}</p><ul class="plugin-cards">${available.map(renderAvailable).join("")}</ul>`;
}
