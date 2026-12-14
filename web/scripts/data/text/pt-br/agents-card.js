export const AGENTS_CARD_TEXT = {
  title: "Agentes",
  empty: "Nenhum agente trabalhando agora. Abra o Claude Code ou o Codex num projeto e ele aparece aqui.",
  main: "Principal",
  subagents: (count) => (count === 1 ? "1 subagente" : `${count} subagentes`),
  tasks: (done, total) => `${done}/${total} tarefas`,
  agentsSpoken: (count) => (count === 1 ? "1 agente" : `${count} agentes`),
  account: (label) => `conta ${label}`,
  open: (name) => `Abrir a ficha de ${name}`,
};
