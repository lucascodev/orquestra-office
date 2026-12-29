export const SESSION_OPTION_TEXT = {
  model: {
    label: "Model",
    unchanged: "Model",
    values: { "claude-opus-5-5": "Opus 5.5", "claude-fable-5-2": "Fable 5.2", "claude-sonnet-5-5": "Sonnet 5.5", "claude-haiku-5-5": "Haiku 5.5" },
  },
  mode: {
    label: "Mode",
    unchanged: "Mode",
    values: { default: "Manual · asks before editing", acceptEdits: "Accept edits", plan: "Plan · only plans" },
  },
  effort: {
    label: "Effort",
    unchanged: "Effort",
    values: { low: "Low effort", medium: "Medium effort", high: "High effort", xhigh: "Very high effort", max: "Maximum effort" },
  },
  switched: "{label}: {value}. It applies from the next reply on.",
  commandSent: "{label}: {value}. The command enters the session as soon as it can run it.",
  failed: "Could not change {label}.",
};
