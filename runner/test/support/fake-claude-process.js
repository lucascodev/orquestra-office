import { stdoutChanges } from "../../src/claude/stdout-changes.js";

const CLEAN_EXIT = Object.freeze({ code: 0, error: "" });

// Like Claude Code, it prints stream-json on stdout; given a sessionId, it announces it in a system init event for every message it is sent.
export function fakeClaudeLauncher({ sessionId = null } = {}) {
  const processes = [];
  const startProcess = ({ cwd, resume, onChange, onExit }) => {
    const stdout = stdoutChanges(onChange);
    const fake = {
      cwd,
      resume,
      sent: [],
      interrupts: 0,
      printEvent: (event) => stdout(`${JSON.stringify(event)}\n`),
      exit: onExit,
      send: (text) => {
        fake.sent.push(text);
        if (sessionId) fake.printEvent({ type: "system", subtype: "init", session_id: sessionId });
      },
      interrupt: () => { fake.interrupts += 1; },
      controls: [],
      setModel: (model) => fake.controls.push({ subtype: "set_model", model }),
      setPermissionMode: (mode) => fake.controls.push({ subtype: "set_permission_mode", mode }),
      stop: () => onExit(CLEAN_EXIT),
    };
    processes.push(fake);
    return fake;
  };
  return { startProcess, processes };
}
