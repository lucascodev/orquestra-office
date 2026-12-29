const SESSION_MARKER = "CLAUDECODE";
const CLAUDE_VARIABLE = /^CLAUDE/;
const YOURS = /^CLAUDE_(CONFIG_DIR|BIN|CODE_GIT_BASH_PATH|CODE_USE_\w+)$/;

// Started from inside a Claude Code session, as when an agent installs the office, the runner would inherit that session's
// variables and every session it opens would take itself for a part of it. Only the settings you make yourself go on.
export function runnerEnvironment(env) {
  if (!env[SESSION_MARKER]) return { ...env };
  return Object.fromEntries(Object.entries(env).filter(([name]) => !CLAUDE_VARIABLE.test(name) || YOURS.test(name)));
}
