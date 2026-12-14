// What a session opened by the office can switch while it runs; the runner accepts these values and no others.
export const SESSION_MODELS = ["claude-opus-5-5", "claude-fable-5-2", "claude-sonnet-5-5", "claude-haiku-5-5"];
export const PERMISSION_MODES = ["default", "acceptEdits", "plan"];
export const SESSION_OPTION = Object.freeze({ MODEL: "model", MODE: "mode" });
