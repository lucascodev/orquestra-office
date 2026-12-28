const documents = (count) => `${count.toLocaleString("pt-BR")} ${count === 1 ? "documento" : "documentos"}`;

export const LIBRARY_TEXT = {
  projectOption: (name, count) => `${name} (${count})`,
  rootFolder: "Raiz do projeto",
  summary: documents,
  foundSummary: (found, total) => `${found.toLocaleString("pt-BR")} de ${documents(total)}`,
  updated: (when) => `lidos ${when}`,
  noProject: "Nenhum projeto",
  nothingYet: "Ainda não há documentos. Eles chegam quando a próxima sessão do Claude Code começar em um projeto.",
  noDocs: "Este projeto não tem arquivos Markdown na raiz nem na pasta docs.",
  nothingFound: "Nenhum documento com essas palavras.",
  outline: "Nesta página",
  backToList: "Voltar à lista",
  backTo: (title) => `Voltar para ${title}`,
  loading: "Carregando…",
  truncated: "O documento é longo e foi cortado aqui. O resto está no arquivo.",
  outdatedCollector: "O coletor em execução é de antes desta tela. Reconstrua-o com docker compose up -d --build e abra uma sessão nova do Claude Code.",
  failed: "Não deu para ler a documentação.",
  docFailed: "Não deu para abrir este documento. Ele pode ter saído do projeto.",
};
