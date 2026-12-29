import { randomUUID } from "node:crypto";
import { SESSION_ENTRY } from "./session-entry-ids.js";
import { SESSION_OPTION } from "./session-options.js";

const ENTRY_LIMIT = 400;

// A resumed session keeps the id of its record, so it is known before Claude Code says it.
export function createSession({ cwd, resume = null, startProcess, now = Date.now }) {
  const state = { id: randomUUID(), sessionId: resume, cwd, status: "starting", startedAt: now(), endedAt: null, entries: [], partial: "", model: null, mode: null };
  const listeners = new Set();
  const sessionWaiters = new Set();

  const emit = (change) => listeners.forEach((listener) => listener(change));
  const isEnded = () => state.status === "ended";

  function addEntry(entry) {
    const stamped = { at: now(), ...entry };
    state.entries = [...state.entries, stamped].slice(-ENTRY_LIMIT);
    state.partial = "";
    emit({ type: "entry", entry: stamped });
  }

  function setStatus(status) {
    if (state.status === status || isEnded()) return;
    state.status = status;
    emit({ type: "status", status });
  }

  function learnSessionId(sessionId) {
    if (state.sessionId === sessionId) return;
    state.sessionId = sessionId;
    emit({ type: "session", sessionId });
    sessionWaiters.forEach((resolve) => resolve(sessionId));
    sessionWaiters.clear();
  }

  function apply(change) {
    if (change.type === "entry") addEntry(change.entry);
    else if (change.type === "status") setStatus(change.status);
    else if (change.type === "session") learnSessionId(change.sessionId);
    else if (change.type === "delta") {
      state.partial += change.text;
      emit(change);
    }
  }

  function end({ code, error }) {
    if (error) addEntry({ kind: "error", textId: SESSION_ENTRY.SESSION_CRASHED, detail: error });
    else addEntry({ kind: "note", textId: SESSION_ENTRY.SESSION_ENDED, subject: code === 0 ? null : String(code), detail: "" });
    state.status = "ended";
    state.endedAt = now();
    emit({ type: "status", status: "ended" });
    sessionWaiters.forEach((resolve) => resolve(state.sessionId));
    sessionWaiters.clear();
  }

  const process = startProcess({ cwd, resume, onChange: apply, onExit: end });

  function send(text) {
    if (isEnded()) return false;
    addEntry({ kind: "prompt", text, detail: "" });
    setStatus("working");
    process.send(text);
    return true;
  }

  // The value was checked by the caller; the session remembers it so the page can show what is in use.
  function setOption(option, value) {
    if (isEnded()) return false;
    if (option === SESSION_OPTION.MODEL) process.setModel(value);
    else process.setPermissionMode(value);
    state[option] = value;
    emit({ type: "option", option, value });
    return true;
  }

  function sessionIdWithin(timeoutMs) {
    if (state.sessionId || isEnded()) return Promise.resolve(state.sessionId);
    return new Promise((resolve) => {
      const timer = setTimeout(() => { sessionWaiters.delete(resolve); resolve(state.sessionId); }, timeoutMs);
      timer.unref?.();
      sessionWaiters.add((sessionId) => { clearTimeout(timer); resolve(sessionId); });
    });
  }

  return {
    id: state.id,
    send,
    interrupt: () => { if (!isEnded()) process.interrupt(); return !isEnded(); },
    stop: () => { if (!isEnded()) process.stop(); return true; },
    setOption,
    sessionIdWithin,
    summary: () => ({ id: state.id, sessionId: state.sessionId, cwd: state.cwd, status: state.status, startedAt: state.startedAt, endedAt: state.endedAt, model: state.model, mode: state.mode }),
    transcript: () => ({ entries: state.entries, partial: state.partial }),
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
