// What the page may switch in a running session. Anything else is refused before it reaches Claude Code.
export const SESSION_MODELS = Object.freeze(["claude-opus-5-5", "claude-fable-5-2", "claude-sonnet-5-5", "claude-haiku-5-5"]);
export const PERMISSION_MODES = Object.freeze(["default", "acceptEdits", "plan"]);

export const SESSION_OPTION = Object.freeze({ MODEL: "model", MODE: "mode" });

const ALLOWED = { [SESSION_OPTION.MODEL]: SESSION_MODELS, [SESSION_OPTION.MODE]: PERMISSION_MODES };

export const isSessionOptionValue = (option, value) => Object.hasOwn(ALLOWED, option) && ALLOWED[option].includes(value);
