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
  effort: {
    label: "Esforço",
    unchanged: "Esforço",
    values: { low: "Esforço baixo", medium: "Esforço médio", high: "Esforço alto", xhigh: "Esforço muito alto", max: "Esforço máximo" },
  },
  switched: "{label}: {value}. Vale a partir da próxima resposta.",
  commandSent: "{label}: {value}. O comando entra na sessão assim que ela puder rodá-lo.",
  failed: "Não deu para trocar {label}.",
};
