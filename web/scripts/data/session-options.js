// What a session opened by the office can switch while it runs; the runner accepts these values and no others.
export const SESSION_MODELS = ["claude-opus-5-5", "claude-fable-5-2", "claude-sonnet-5-5", "claude-haiku-5-5"];
export const PERMISSION_MODES = ["default", "acceptEdits", "plan"];
export const SESSION_OPTION = Object.freeze({ MODEL: "model", MODE: "mode", EFFORT: "effort" });
// A session opened in a terminal or in VS Code switches through slash commands its mod runs: /model and /effort, no mode.
export const EFFORT_LEVELS = ["low", "medium", "high", "xhigh", "max"];
// How each kind of session takes the switch: the runner's control requests, or a slash command run by the mod.
export const OPTION_ROUTE = Object.freeze({ RUNNER: "runner", COMMAND: "command" });
