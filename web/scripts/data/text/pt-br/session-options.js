export const SESSION_OPTION_TEXT = {
  model: {
    label: "Modelo",
    unchanged: "Modelo",
    values: { "claude-opus-5-5": "Opus 5.5", "claude-fable-5-2": "Fable 5.2", "claude-sonnet-5-5": "Sonnet 5.5", "claude-haiku-5-5": "Haiku 5.5" },
  },
  mode: {
    label: "Modo",
    unchanged: "Modo",
    values: { default: "Manual · pede antes de editar", acceptEdits: "Aceitar edições", plan: "Plano · só planeja" },
  },
  switched: "{label}: {value}. Vale a partir da próxima resposta.",
  failed: "Não deu para trocar {label}.",
};
