import { logEntryText } from "../domain/office/agent-action-text.js";
import { isWorking } from "../domain/office/agent-status.js";
import { ownValueOf } from "../domain/shared/own-value.js";
import { ago } from "../view/shared/format.js";
import { renderPendingCard } from "../view/sheet/pending-request-view.js";
import { renderEntries, renderHistory } from "../view/terminal/terminal-entries.js";
import { decisionOf, submitDecision, toggleOption } from "./decision-form.js";
import { COMPOSER_TEXT } from "../data/text/pt-br/composer.js";
import { SESSION_OPTION_TEXT } from "../data/text/pt-br/session-options.js";
import { messageWithAttachments } from "../domain/composer/attachment-message.js";
import { fillPhrase } from "../domain/text/fill-phrase.js";
import { OPTION_ROUTE } from "../data/session-options.js";
import { createComposer } from "./composer.js";
import { createTerminalPane } from "./terminal-pane.js";
import { createWorkTabs } from "./work-tabs.js";

const LIVE_STATUS = { starting: "abrindo a sessão…", working: "trabalhando…", idle: "aguardando sua mensagem", ended: "sessão encerrada" };
const LIVE_WORKING = "working";
const WORKING_TEXT = "trabalhando…";
const FIRST_ANSWER = "[data-pending] [data-option], [data-pending] input";

const logAsHistory = (agent) => (agent.log ?? []).map((item) => ({ at: item.at, kind: "note", text: logEntryText(item), detail: "" }));

function queueStatus(queued) {
  if (!queued) return "";
  return queued === 1 ? "1 mensagem na fila, esperando o fim do turno." : `${queued} mensagens na fila, esperando o fim do turno.`;
}

// The agent's sheet, in the drawer over the map. The view draws it, onOpen and onClose place it on the page, and actions
// answer the buttons a view adds with data-action.
export function createAgentPanel({ sheet, control, view, clockNow = Date.now, onOpen = () => {}, onClose = () => {}, actions = {} }) {
  let agentKey = null;
  let isLive = false;
  let shownRequestId = null;
  let historyStamp = null;
  let colleagues = {};
  let terminal = null;
  let composer = null;
  let stopWatching = () => {};
  const workTabs = createWorkTabs({ sheet, control, view, clockNow });

  const slot = (name) => sheet.querySelector(`[data-slot="${name}"]`);

  function close() {
    if (!agentKey) return;
    const closedKey = agentKey;
    agentKey = null;
    stopWatching();
    workTabs.close();
    sheet.hidden = true;
    onClose(closedKey);
  }

  function showRequest(request, agent) {
    const id = request?.id ?? null;
    if (id === shownRequestId) return;
    shownRequestId = id;
    slot("pending").innerHTML = request ? renderPendingCard(request, agent.name, { hasTerminal: !isLive }) : "";
    if (request) workTabs.showNow();
  }

  async function refreshHistory(agent) {
    const stamp = `${agent.key}|${agent.updatedAt}`;
    if (stamp === historyStamp) return;
    historyStamp = stamp;
    const entries = await control.loadHistory(agent).catch(() => []);
    if (agentKey !== agent.key || isLive) return;
    const colleagueOf = (key) => (Object.hasOwn(colleagues, key) ? colleagues[key] : null);
    terminal.show(renderHistory(entries.length ? entries : logAsHistory(agent), { colleagueOf }));
  }

  function watchLiveTerminal(agent) {
    return control.watchTerminal(agent, {
      onSnapshot: ({ entries, partial }) => terminal.showLive(renderEntries(entries), partial),
      onChange: (change) => {
        if (change.type === "delta") terminal.stream(change.text);
        if (change.type === "entry") terminal.append(renderEntries([change.entry]));
      },
    });
  }

  const FOCUS_TARGETS = {
    request: () => sheet.querySelector(FIRST_ANSWER),
    // An agent that takes no messages still has its terminal to read.
    message: () => {
      workTabs.showNow();
      return sheet.querySelector(".composer textarea") ?? slot("history");
    },
  };

  function placeFocus(target) {
    const wanted = ownValueOf(FOCUS_TARGETS, target)?.() ?? null;
    (wanted ?? sheet.querySelector("[data-close]")).focus();
  }

  function open(agent, context, { focus = "close" } = {}) {
    stopWatching();
    agentKey = agent.key;
    isLive = Boolean(context.liveStatus);
    shownRequestId = null;
    historyStamp = null;
    sheet.innerHTML = view.shell(agent, { ...context, isLive });
    workTabs.open(agent.key);
    terminal = createTerminalPane(sheet.querySelector("[data-pane]"));
    const form = sheet.querySelector(".composer");
    composer = form ? createComposer({ form, upload: control.uploadAttachment, onStatus: (text, isError) => showStatus(form, text, isError) }) : null;
    onOpen(agent);
    sheet.hidden = false;
    stopWatching = isLive ? watchLiveTerminal(agent) : () => {};
    update(agent, context);
    placeFocus(focus);
  }

  function update(agent, context) {
    if (!agentKey) return;
    if (!agent) {
      close();
      return;
    }
    if (Boolean(context.liveStatus) !== isLive) {
      open(agent, context);
      return;
    }
    colleagues = context.colleagues ?? {};
    slot("identity").innerHTML = view.identity(agent, context);
    slot("facts").innerHTML = view.facts(agent, context);
    showRequest(context.request, agent);
    workTabs.render(agent);
    const status = sheet.querySelector(".composer-status");
    if (status && status.dataset.error !== "true") status.textContent = queueStatus(context.queued);
    const foot = slot("history-foot");
    if (isLive) {
      foot.toggleAttribute("data-working", context.liveStatus === LIVE_WORKING);
      foot.textContent = ownValueOf(LIVE_STATUS, context.liveStatus) ?? "";
      return;
    }
    // While the agent works, the foot says so with a moving mark, as the editor's panel does under its last line.
    const working = isWorking(agent);
    foot.toggleAttribute("data-working", working);
    foot.textContent = [working ? WORKING_TEXT : "", `atualizado ${ago(agent.updatedAt)}`, `${agent.tools ?? 0} ferramentas`].filter(Boolean).join(" · ");
    refreshHistory(agent);
  }

  function showStatus(form, text, isError) {
    const status = form.querySelector(".composer-status");
    status.dataset.error = String(isError);
    status.textContent = text;
  }

  async function sendMessage(form) {
    const field = form.elements.message;
    const text = field.value.trim();
    if (!text && !composer?.count()) return;
    form.toggleAttribute("aria-busy", true);
    try {
      const attachments = composer?.count() ? await composer.uploadAll() : [];
      const wasSent = await control.sendMessage(agentKey, messageWithAttachments(text, attachments)).catch(() => false);
      if (!wasSent) return showStatus(form, COMPOSER_TEXT.failed, true);
      field.value = "";
      composer?.clear();
      return showStatus(form, "", false);
    } catch (error) {
      return showStatus(form, error.message, true);
    } finally {
      form.toggleAttribute("aria-busy", false);
    }
  }

  const LIVE_ACTIONS = { interrupt: control.interruptSession, stop: control.stopSession };

  sheet.addEventListener("click", (event) => {
    if (event.target.closest("[data-close]")) return close();
    const option = event.target.closest("[data-option]");
    if (option) return toggleOption(option);
    const decision = decisionOf(event.target.closest("[data-decide]"));
    if (decision) return submitDecision(control, decision.card, decision.action);
    const live = event.target.closest("[data-live]");
    if (live) return LIVE_ACTIONS[live.dataset.live]?.(agentKey);
    const action = event.target.closest("[data-action]");
    if (action) return ownValueOf(actions, action.dataset.action)?.(agentKey, action);
    return undefined;
  });

  // A live session switches through the runner; a session with the mod gets the slash command as a message it runs.
  const SWITCHES = {
    [OPTION_ROUTE.RUNNER]: (option, value) => control.setSessionOption(agentKey, option, value),
    [OPTION_ROUTE.COMMAND]: (option, value) => control.sendMessage(agentKey, `/${option} ${value}`),
  };
  const SWITCHED_TEXT = { [OPTION_ROUTE.RUNNER]: SESSION_OPTION_TEXT.switched, [OPTION_ROUTE.COMMAND]: SESSION_OPTION_TEXT.commandSent };

  async function switchOption(select) {
    const form = select.closest("form");
    const { sessionOption: option, route } = select.dataset;
    const text = SESSION_OPTION_TEXT[option];
    const value = text.values[select.value];
    const wasSwitched = await (ownValueOf(SWITCHES, route)?.(option, select.value) ?? Promise.resolve(false)).catch(() => false);
    showStatus(form, fillPhrase(wasSwitched ? SWITCHED_TEXT[route] : SESSION_OPTION_TEXT.failed, { label: text.label, value }), !wasSwitched);
  }

  sheet.addEventListener("change", (event) => {
    const select = event.target.closest("[data-session-option]");
    if (select) switchOption(select);
  });

  sheet.addEventListener("submit", (event) => {
    event.preventDefault();
    if (event.target.matches(".composer")) sendMessage(event.target);
  });

  return { open, update, close, placeFocus, openAgentKey: () => agentKey };
}
