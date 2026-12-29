import { matchesAll, wordsOf } from "../../domain/office/word-match.js";

const doc = (path, title, body) => ({ path, title, text: `# ${title}\n\n${body}\n`, isTruncated: false });

const EVERY_PROJECT = [
  doc("README.md", "Comece por aqui", "O que o projeto faz e como rodar na sua máquina.\n\n## Rodar\n\n```sh\nnpm install\nnpm run dev\n```\n\n## Comandos\n\n| Comando | O que faz |\n|---|---|\n| `npm test` | Roda os testes |\n| `npm run build` | Gera a versão de produção |\n\n## Ler depois\n\n- [Arquitetura](docs/arquitetura.md): como o código está dividido.\n- [Como publicar](docs/deploy.md#antes-de-publicar): o que conferir antes de uma versão."),
  doc("CHANGELOG.md", "Mudanças", "## 1.4.0\n\n- Cupom de desconto no fechamento do pedido.\n- Busca que ignora acentos.\n\n## 1.3.0\n\n- Os e-mails saem por uma fila."),
  doc("docs/arquitetura.md", "Arquitetura", "As camadas dependem só para dentro: **domínio**, casos de uso, adaptadores e telas.\n\n## Domínio\n\nAs regras do pedido, sem banco nem tela.\n\n## Casos de uso\n\n```js\nexport async function fecharPedido({ pedidos, fila }, id) {\n  const pedido = await pedidos.buscar(id);\n  await fila.enviar(\"confirmacao\", pedido.fechar());\n}\n```\n\n## Adaptadores\n\nO banco e a fila. As escolhas estão em [Banco de dados](decisoes/0001-banco-de-dados.md) e [Fila de e-mails](decisoes/0002-fila-de-emails.md)."),
  doc("docs/deploy.md", "Como publicar", "## Antes de publicar\n\n- [x] Testes passando\n- [ ] Migração revisada\n\n## Publicar\n\n1. Crie a tag da versão.\n2. Acompanhe o ambiente de testes por dez minutos.\n\n## Voltar atrás\n\nPublique de novo a tag anterior."),
  doc("docs/decisoes/0001-banco-de-dados.md", "0001 Banco de dados", "**Decisão:** Postgres.\n\n**Por quê:** relatórios com junções e transações no pagamento."),
  doc("docs/decisoes/0002-fila-de-emails.md", "0002 Fila de e-mails", "**Decisão:** os e-mails saem por uma fila, para o pedido não esperar por eles."),
];
const FEWEST_DOCS = 1;

// Each project has a different part of them, so the bookcases do not all look alike.
const docsOf = (index) => EVERY_PROJECT.slice(0, Math.max(FEWEST_DOCS, EVERY_PROJECT.length - (index * 2) % EVERY_PROJECT.length));

export const demoDocCounts = (projects) => Object.fromEntries(Object.keys(projects).map((key, index) => [key, docsOf(index).length]));

export const demoLibrary = (projects, now) => ({
  projects: Object.values(projects).map(({ key, name }, index) => ({ key, name, updatedAt: now, docs: docsOf(index).map(({ path, title }) => ({ path, title })) })),
});

export const demoDoc = (path) => EVERY_PROJECT.find((candidate) => candidate.path === path) ?? null;

export function searchDemoDocs(query) {
  const words = wordsOf(query);
  const hasAWord = (line) => words.some((word) => matchesAll([word], [line]));
  return EVERY_PROJECT.filter(({ text }) => matchesAll(words, [text])).map(({ path, text }) => ({ path, excerpt: text.split("\n").find(hasAWord) ?? "" }));
}
