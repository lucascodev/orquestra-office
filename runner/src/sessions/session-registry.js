import { toMessageText } from "./message-text.js";
import { NO_RECENT_SESSIONS } from "./recent-sessions.js";
import { SESSION_ERROR } from "./session-error-ids.js";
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
    if (!chosen) return SESSION_ERROR.UNKNOWN_CONVERSATION;
    return chosen.isOpen ? SESSION_ERROR.CONVERSATION_OPEN : null;
  }

  function open({ cwd, prompt, resume = null }) {
    const folder = folderOf(cwd);
    const firstMessage = toMessageText(prompt);
    if (!folder) return { error: SESSION_ERROR.UNKNOWN_FOLDER };
    if (!firstMessage) return { error: SESSION_ERROR.EMPTY_MESSAGE };
    if (openSummaries().length >= MAX_OPEN_SESSIONS) return { error: SESSION_ERROR.TOO_MANY_SESSIONS, limit: MAX_OPEN_SESSIONS };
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
