export const DEMO_REPLY = [
  "O teste usava o caminho da URL direto, que no Windows começa com **uma barra a mais**.",
  "",
  "- troquei por `fileURLToPath` nos dois testes",
  "- os **27 testes** passam no Windows e no Linux",
  "",
  "```js",
  "const webDir = fileURLToPath(new URL(\"../../web\", import.meta.url));",
  "```",
].join("\n");

export const DEMO_PARTIAL = "O teste usava o caminho da URL direto, que no Windows começa com **uma barra a mais**. Vou trocar por `fileURLToPath`";

export const DEMO_NOTES = [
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

export const DEMO_LOG = [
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

export const DEMO_TERMINAL = {
  request: "Deixa os testes do coletor passando no Windows.",
  webSearch: "node fileURLToPath windows caminho com barra a mais",
  runTests: "Rodar os testes",
  notesPath: "docs/notas-windows.md",
  chainedCommand: "cd C:/projetos/loja/collector && npm test 2>&1 | tail -4; git status --short | grep -v '^??'",
  seeBranch: "Ver o que mudou no ramo",
  askReview: "Pedir a revisão do ajudante novo",
  review: "Revise o `test/paths.js` e diga se o `pathOf` cobre os caminhos com espaço.",
  report: "## Revisão do `pathOf`\n\nO **ajudante cobre** os caminhos com espaço e com acento; só falta um teste para `file:///` com host.\n\n- `pathOf(\"../../web\")` volta o caminho certo no Windows\n- nenhum teste quebrou",
};
