// Labels of the read-only terminal history in the agent's sheet.
export const HISTORY_TEXT = {
  empty: "Sem registros ainda.",
  you: "Você",
  viaOffice: "pelo escritório",
  reply: "Resposta",
  brief: "Tarefa recebida",
  command: "comando",
  output: "saída",
  noOutput: "sem saída",
  preview: "prévia",
  source: "ver o texto cru",
  clipped: "Mostrando só o começo do arquivo.",
  explored: "Explorou o código",
  toolStates: { running: "rodando", ok: "concluído", failed: "falhou", unknown: "sem resultado" },
  readCounts: {
    Read: { one: "{count} leitura", other: "{count} leituras" },
    Grep: { one: "{count} busca", other: "{count} buscas" },
    Glob: { one: "{count} procura de arquivos", other: "{count} procuras de arquivos" },
    other: { one: "{count} consulta", other: "{count} consultas" },
  },
};
