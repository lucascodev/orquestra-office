import { toMessageText } from "./message-text.js";
import { NO_RECENT_SESSIONS } from "./recent-sessions.js";
import { createSession } from "./session.js";

const MAX_OPEN_SESSIONS = 8;
const ENDED_SESSION_TTL_MS = 10 * 60_000;

export function createSessionRegistry({ startProcess, isDirectory, recentSessions = NO_RECENT_SESSIONS, now = Date.now }) {
  const sessions = new Map();

  function forgetOldSessions() {
    for (const [id, session] of sessions) {
      const { endedAt } = session.summary();
      if (endedAt && now() - endedAt > ENDED_SESSION_TTL_MS) sessions.delete(id);
    }
  }

  const openSummaries = () => [...sessions.values()].map((session) => session.summary()).filter(({ status }) => status !== "ended");

  const folderOf = (cwd) => {
    const folder = typeof cwd === "string" ? cwd.trim() : "";
    return folder && isDirectory(folder) ? folder : null;
  };

  const recentIn = (folder) => recentSessions.list(folder, new Set(openSummaries().map(({ sessionId }) => sessionId)));

  // Only what the list of this very folder offers can be resumed, so the page never chooses an argument for Claude Code.
  function whyNotResume(folder, resume) {
    const chosen = recentIn(folder).find(({ id }) => id === resume);
    if (!chosen) return "Essa conversa não está entre as recentes desta pasta.";
    return chosen.isOpen ? "Essa conversa ainda está aberta. Encerre-a antes de continuar por aqui." : null;
  }

  function open({ cwd, prompt, resume = null }) {
    const folder = folderOf(cwd);
    const firstMessage = toMessageText(prompt);
    if (!folder) return { error: "Essa pasta não existe nesta máquina." };
    if (!firstMessage) return { error: "Escreva a primeira mensagem para o agente." };
    if (openSummaries().length >= MAX_OPEN_SESSIONS) return { error: `Já existem ${MAX_OPEN_SESSIONS} sessões abertas pelo escritório. Encerre uma antes.` };
    const refusal = resume === null ? null : whyNotResume(folder, resume);
    if (refusal) return { error: refusal };
    const session = createSession({ cwd: folder, resume, startProcess, now });
    sessions.set(session.id, session);
    session.send(firstMessage);
    return { session };
  }

  return {
    open,
    recent: (cwd) => {
      const folder = folderOf(cwd);
      return folder ? recentIn(folder) : [];
    },
    get: (id) => sessions.get(id) ?? null,
    list: () => {
      forgetOldSessions();
      return [...sessions.values()].map((session) => session.summary());
    },
    stopAll: () => sessions.forEach((session) => session.stop()),
  };
}
