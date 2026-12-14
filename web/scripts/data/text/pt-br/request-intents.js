const USE_TOOL = { withSubject: "quer usar {subject}", withoutSubject: "quer usar uma ferramenta" };

export const QUESTION_INTENT = "tem uma pergunta";
export const TOOL_INTENT = USE_TOOL;

export const REQUEST_INTENTS = {
  "run-command": "quer rodar um comando",
  "write-file": { withSubject: "quer escrever {subject}", withoutSubject: "quer escrever um arquivo" },
  "edit-file": { withSubject: "quer editar {subject}", withoutSubject: "quer editar um arquivo" },
  "read-file": { withSubject: "quer ler {subject}", withoutSubject: "quer ler um arquivo" },
  "search-code": { withSubject: "quer buscar “{subject}” no código", withoutSubject: "quer buscar no código" },
  "find-files": { withSubject: "quer procurar arquivos {subject}", withoutSubject: "quer procurar arquivos" },
  "open-page": "quer abrir uma página",
  "search-web": "quer pesquisar na web",
  delegate: { withSubject: "quer delegar para {subject}", withoutSubject: "quer delegar uma tarefa" },
  "send-message": { withSubject: "quer mandar uma mensagem: {subject}", withoutSubject: "quer mandar uma mensagem" },
  "use-tool": USE_TOOL,
  "ask-question": QUESTION_INTENT,
  "present-plan": "quer que você aprove o plano",
  "mcp-action": { withSubject: "quer usar uma ferramenta: {subject}", withoutSubject: "quer usar uma ferramenta" },
  "load-tools": "quer carregar ferramentas",
  "stop-task": "quer parar uma tarefa",
  "read-task-output": "quer ler a saída de uma tarefa",
};
