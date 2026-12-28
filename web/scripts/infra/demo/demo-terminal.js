import { agentActionText } from "../../domain/office/agent-action-text.js";

const MIN = 60_000;

const DEMO_REPLY = [
  "O teste usava o caminho da URL direto, que no Windows começa com **uma barra a mais**.",
  "",
  "- troquei por `fileURLToPath` nos dois testes",
  "- os **27 testes** passam no Windows e no Linux",
  "",
  "```js",
  "const webDir = fileURLToPath(new URL(\"../../web\", import.meta.url));",
  "```",
].join("\n");

const DEMO_DIFF = [
  "- const webDir = new URL(\"../../web\", import.meta.url).pathname;",
  "- const server = createServer({ webDir });",
  "+ const webDir = fileURLToPath(new URL(\"../../web\", import.meta.url));",
  "+ const server = createServer({ webDir, port: 0 });",
].join("\n");

const DEMO_HELPER = "import { fileURLToPath } from \"node:url\";\n\nexport const pathOf = (relative) => fileURLToPath(new URL(relative, import.meta.url));";

export function demoTerminal(target) {
  return { entries: demoHistory(target).slice(0, 5), partial: "O teste usava o caminho da URL direto, que no Windows começa com **uma barra a mais**. Vou trocar por `fileURLToPath`" };
}

const DEMO_NOTES = [
  "---",
  "status: rascunho",
  "criado: \"13/12/2026\"",
  "---",
  "",
  "# Testes do coletor no Windows",
  "",
  "O caminho da URL começava com **uma barra a mais** (`/C:/...`), e o servidor não achava a página.",
  "",
  "## O que mudou",
  "",
  "| Arquivo | Mudança |",
  "|---|---|",
  "| `server.test.js` | usa `fileURLToPath` |",
  "| `test/paths.js` | ajudante novo, `pathOf` |",
  "",
  "## Pendências",
  "",
  "- [x] rodar no Windows",
  "- [ ] rodar no Linux pela CI",
].join("\n");

const DEMO_FAILURE = "✖ serves the office page (12.4ms)\n  Error: ENOENT: no such file or directory, open 'C:\\C:\\projects\\web\\index.html'\nℹ tests 27\nℹ pass 26\nℹ fail 1";
const DEMO_LOG = [
  "a41c2e9 fix(collector): caminho da página no Windows",
  "9be03d1 test(collector): servidor sobe numa porta livre",
  "77f1a20 feat(web): prévia dos documentos escritos",
  "5d0c8e4 feat(web): comandos por passo",
  "3a9e612 refactor(collector): leitura do registro em partes",
  "e21b7c0 docs: como rodar os testes no Windows",
  "c0d4f15 fix(web): cópia do comando sem o prompt",
  "b88e3a2 feat(runner): troca de modelo na sessão",
  "0f6a9d7 chore: atualiza as dependências",
  "6e2c1b4 feat(web): miniaturas das imagens enviadas",
  "41d7e8a fix(collector): segredos mascarados na saída",
  "2c95f03 test(web): arquitetura das camadas",
].join("\n");

const DEMO_PASSED = "ℹ tests 27\nℹ suites 4\nℹ pass 27\nℹ fail 0";

const demoSearch = (at) => [
  { at: at - MIN, kind: "tool", toolName: "WebSearch", summaryId: "search-web", subject: null, detail: "node fileURLToPath windows caminho com barra a mais", toolUseId: "demo-11", result: "ok" },
];

export function demoHistory(target) {
  const at = target.updatedAt;
  return [
    { at: at - 9 * MIN, kind: "prompt", text: "Deixa os testes do coletor passando no Windows.", detail: "" },
    { at: at - 8 * MIN, kind: "tool", toolName: "Read", summaryId: "read-file", subject: "collector/test/server.test.js", detail: "", toolUseId: "demo-1", result: "ok" },
    { at: at - 8 * MIN, kind: "tool", toolName: "Grep", summaryId: "search-code", subject: "import.meta.url", detail: "collector", toolUseId: "demo-2", result: "ok" },
    { at: at - 8 * MIN, kind: "tool", toolName: "Glob", summaryId: "find-files", subject: "**/*.test.js", detail: "", toolUseId: "demo-3", result: "ok" },
    { at: at - 7 * MIN, kind: "tool", toolName: "Bash", summaryId: "run-command", subject: "Rodar os testes", detail: "cd collector && npm test -- --test-reporter=spec", toolUseId: "demo-4", result: "failed", exitCode: 1, output: DEMO_FAILURE },
    { at: at - 4 * MIN, kind: "tool", toolName: "Edit", summaryId: "edit-file", subject: "collector/test/server.test.js", detail: DEMO_DIFF, toolUseId: "demo-5", result: "ok" },
    { at: at - 3 * MIN, kind: "tool", toolName: "Write", summaryId: "write-file", subject: "collector/test/paths.js", detail: DEMO_HELPER, toolUseId: "demo-6", result: "ok" },
    { at: at - 3 * MIN, kind: "tool", toolName: "Write", summaryId: "write-file", subject: "docs/notas-windows.md", detail: DEMO_NOTES, toolUseId: "demo-8", result: "ok" },
    { at: at - 3 * MIN, kind: "tool", toolName: "Bash", summaryId: "run-command", subject: null, detail: "cd C:/projetos/loja/collector && npm test 2>&1 | tail -4; git status --short | grep -v '^??'", toolUseId: "demo-7", result: "ok", exitCode: 0, output: DEMO_PASSED },
    { at: at - 3 * MIN, kind: "tool", toolName: "Bash", summaryId: "run-command", subject: "Ver o que mudou no ramo", detail: "git log --oneline -12", toolUseId: "demo-10", result: "ok", exitCode: 0, output: DEMO_LOG },
    { at: at - 3 * MIN, kind: "tool", toolName: "SendMessage", summaryId: "send-message", subject: "Pedir a revisão do ajudante novo", detail: "Revise o `test/paths.js` e diga se o `pathOf` cobre os caminhos com espaço.", toolUseId: "demo-9", result: "ok" },
    { at: at - 2 * MIN, kind: "report", text: "## Revisão do `pathOf`\n\nO **ajudante cobre** os caminhos com espaço e com acento; só falta um teste para `file:///` com host.\n\n- `pathOf(\"../../web\")` volta o caminho certo no Windows\n- nenhum teste quebrou", detail: "" },
    { at: at - 2 * MIN, kind: "reply", text: DEMO_REPLY, detail: "" },
    ...(target.activity === "web" ? demoSearch(at) : []),
    { at, kind: "note", text: agentActionText(target), detail: "" },
  ];
}
