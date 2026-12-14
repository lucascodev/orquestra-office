import { PLUGINS_TEXT } from "../../data/text/pt-br/plugins.js";
import { esc } from "../shared/escape-html.js";

export function renderOfficePlugin(office) {
  const items = PLUGINS_TEXT.officeItems.map(([name, what]) => `<li><b>${esc(name)}</b> <span class="hq-muted">${esc(what)}</span></li>`).join("");
  return `<p>${office?.isInstalled ? PLUGINS_TEXT.officeInstalled : PLUGINS_TEXT.officeFromRunner}</p><ul class="plugins-list">${items}</ul>`;
}

export function renderInstalledPlugins(installed) {
  if (installed.length === 0) return `<p class="hq-muted">${PLUGINS_TEXT.noneInstalled}</p>`;
  return `<ul class="plugins-list">${installed.map((plugin) => `<li class="plugins-row">
      <span class="plugins-name"><b>${esc(plugin.id)}</b> <span class="hq-muted">${esc(plugin.version)} · ${plugin.isEnabled ? PLUGINS_TEXT.enabled : PLUGINS_TEXT.disabled}</span></span>
      <button type="button" class="btn btn-sm btn-secondary" data-plugin-toggle="${esc(plugin.id)}" data-turn-on="${!plugin.isEnabled}">${plugin.isEnabled ? PLUGINS_TEXT.turnOff : PLUGINS_TEXT.turnOn}</button>
    </li>`).join("")}</ul>`;
}

export function renderAvailablePlugins(available) {
  if (available.length === 0) return `<p class="hq-muted">${PLUGINS_TEXT.noResults}</p>`;
  return `<ul class="plugins-list">${available.map((plugin) => `<li class="plugins-row">
      <span class="plugins-name"><b>${esc(plugin.name)}</b> <span class="hq-muted">${esc(plugin.marketplace)} · ${PLUGINS_TEXT.installs(plugin.installCount)}</span>
        <span class="plugins-description">${esc(plugin.description)}</span></span>
      ${plugin.isInstalled
    ? `<span class="badge">${PLUGINS_TEXT.installedMark}</span>`
    : `<button type="button" class="btn btn-sm btn-primary" data-plugin-install="${esc(plugin.id)}">${PLUGINS_TEXT.install}</button>`}
    </li>`).join("")}</ul>`;
}

export function renderUserSkills(skills) {
  if (skills.length === 0) return `<p class="hq-muted">${PLUGINS_TEXT.noSkills}</p>`;
  return `<ul class="plugins-list">${skills.map((skill) => `<li><b>${esc(skill.name)}</b>${skill.description ? ` <span class="hq-muted">${esc(skill.description)}</span>` : ""}</li>`).join("")}</ul>`;
}
