import { spawn } from "node:child_process";
import { PERMISSION_PROMPT_ARGS, refusalEntryOf, refusalOf } from "./permission-prompt.js";
import { stdoutChanges } from "./stdout-changes.js";

const STREAM_ARGS = ["-p", "--input-format", "stream-json", "--output-format", "stream-json", "--verbose", "--include-partial-messages", ...PERMISSION_PROMPT_ARGS];
const STDERR_TAIL = 2_000;
const STOP_GRACE_MS = 5_000;

const NO_EXTRA_ARGS = () => [];

export const claudeArgsOf = ({ model = "", extra = [], resume = null }) => [
  ...STREAM_ARGS, ...(model ? ["--model", model] : []), ...extra, ...(resume ? ["--resume", resume] : []),
];

// extraArgs is asked at every start, so a plugin installed while the runner is up changes the next session.
export function createClaudeLauncher({ command = "claude", model = "", extraArgs = NO_EXTRA_ARGS } = {}) {
  return function startClaudeProcess({ cwd, resume = null, onChange, onExit }) {
    const child = spawn(command, claudeArgsOf({ model, extra: extraArgs(), resume }), { cwd, stdio: ["pipe", "pipe", "pipe"], windowsHide: true });
    let stderrTail = "";
    let hasExited = false;
    let controlRequests = 0;

    const exitOnce = (outcome) => {
      if (hasExited) return;
      hasExited = true;
      onExit(outcome);
    };
    const write = (message) => {
      if (!hasExited && child.stdin.writable) child.stdin.write(`${JSON.stringify(message)}\n`);
    };

    child.stdout.setEncoding("utf8");
    // What the office hooks left undecided is refused, and the session shows the refusal like any other.
    const refuse = (undecided) => {
      write(refusalOf(undecided.requestId));
      onChange(refusalEntryOf(undecided));
    };
    child.stdout.on("data", stdoutChanges(onChange, refuse));
    child.stderr.setEncoding("utf8");
    child.stderr.on("data", (chunk) => { stderrTail = (stderrTail + chunk).slice(-STDERR_TAIL); });
    child.stdin.on("error", () => { /* the process is gone; "exit" reports it */ });
    child.on("error", (error) => exitOnce({ code: null, error: error.message }));
    child.on("exit", (code) => exitOnce({ code, error: code === 0 ? "" : stderrTail.trim() }));

    // Interrupting, switching the model and the permission mode go through Claude Code's control requests on stdin.
    const control = (request) => {
      controlRequests += 1;
      write({ type: "control_request", request_id: `office-${controlRequests}`, request });
    };

    return {
      send: (text) => write({ type: "user", message: { role: "user", content: [{ type: "text", text }] } }),
      interrupt: () => control({ subtype: "interrupt" }),
      setModel: (model) => control({ subtype: "set_model", model }),
      setPermissionMode: (mode) => control({ subtype: "set_permission_mode", mode }),
      stop: () => {
        if (hasExited) return;
        child.stdin.end();
        setTimeout(() => { if (!hasExited) child.kill(); }, STOP_GRACE_MS).unref();
      },
    };
  };
}
