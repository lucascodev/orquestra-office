import { NEW_SESSION_TEXT } from "../data/text/pt-br/new-session.js";
import { agentKeyOfSession } from "../domain/office/live-sessions.js";
import { renderRecentSessions } from "../view/office/recent-sessions-view.js";

const FOLDER_DELAY_MS = 300;

/** Opens a session in a folder, from scratch or going on with one of the folder's closed conversations. */
export function createNewSessionDialog({ dialog, control, hasAgent, onSeeAgent, onOpened }) {
  const form = dialog.querySelector("form");
  const error = dialog.querySelector('[role="alert"]');
  const submit = form.querySelector('[type="submit"]');
  const recent = form.querySelector("[data-recent-sessions]");
  const promptLabel = form.querySelector("[data-prompt-label]");
  let folderTimer = null;
  let shownFolder = "";

  const folderNow = () => form.elements.cwd.value.trim();
  const chosenSession = () => form.elements.resume?.value || null;

  function showMode() {
    const mode = NEW_SESSION_TEXT.modes[chosenSession() ? "resume" : "fresh"];
    promptLabel.textContent = mode.prompt;
    submit.textContent = mode.submit;
  }

  function showRecent(sessions) {
    recent.innerHTML = renderRecentSessions(sessions.map((session) => {
      const agentKey = agentKeyOfSession({ sessionId: session.id });
      return { ...session, agentKey: session.isOpen && hasAgent(agentKey) ? agentKey : null };
    }));
    recent.hidden = sessions.length === 0;
    showMode();
  }

  // The list of one folder never stays under the name of another, not even while the next one loads.
  async function loadRecent() {
    const folder = folderNow();
    shownFolder = folder;
    showRecent([]);
    const sessions = folder ? await control.loadRecentSessions(folder).catch(() => null) : null;
    if (sessions && shownFolder === folder && folderNow() === folder) showRecent(sessions);
  }

  function show(folder) {
    form.reset();
    form.elements.cwd.value = folder;
    error.hidden = true;
    dialog.showModal();
    (folder ? form.elements.prompt : form.elements.cwd).focus();
    loadRecent();
  }

  function setBusy(isBusy) {
    submit.disabled = isBusy;
    submit.setAttribute("aria-busy", String(isBusy));
  }

  dialog.querySelector("[data-cancel]").addEventListener("click", () => dialog.close());

  form.elements.cwd.addEventListener("input", () => {
    clearTimeout(folderTimer);
    showRecent([]);
    folderTimer = setTimeout(loadRecent, FOLDER_DELAY_MS);
  });

  recent.addEventListener("change", () => {
    showMode();
    form.elements.prompt.focus();
  });

  recent.addEventListener("click", (event) => {
    const button = event.target.closest("[data-see-agent]");
    if (!button) return;
    dialog.close();
    onSeeAgent(button.dataset.seeAgent);
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    setBusy(true);
    const { session, error: message } = await control.openSession(folderNow(), form.elements.prompt.value.trim(), chosenSession());
    setBusy(false);
    if (!session) {
      error.textContent = message;
      error.hidden = false;
      return;
    }
    dialog.close();
    onOpened(session);
  });

  return { show };
}
