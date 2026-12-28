export const NOTIFY_PLAN = `# Encadear o notify do Codex

O config.toml já tem o notify do app do Codex, e o Codex só aceita um. Em vez de desistir, o escritório roda um script que avisa o escritório e depois entrega o mesmo turno ao comando antigo, sem shell.

## Passos

1. Criar \`hooks/lib/codex-chain.mjs\`: monta o comando encadeado e lê de volta o anterior
2. \`applyNotify\` encadeia um notify de uma linha só; \`--remove\` devolve o comando antigo
3. Criar \`hooks/office-codex-notify.mjs\`: avisa o escritório e roda o anterior ao mesmo tempo
4. Testes de cada parte, vistos falhar sem o código
5. Guia em inglês e em português e changelog

## Riscos

Uma atualização do app do Codex pode regravar o notify dele. Basta rodar o instalador de novo.`;

export const NOTIFY_PLAN_FIRST = `# Encadear o notify do Codex

Trocar o notify do Codex pelo do escritório e avisar o usuário no instalador.

## Passos

1. Gravar o notify do escritório no config.toml
2. Avisar quando já havia outro`;

export const LANDING_PLAN = `# Página de preços do site institucional

A página de preços some do menu desde a troca de tema. O plano refaz a página com os três planos e liga o menu de novo.

## Passos

1. Ler \`src/pages/precos.astro\` e o menu em \`src/components/Menu.astro\`
2. Criar a tabela de planos com os dados de \`content/planos.json\`
3. Religar o item **Preços** no menu, em português e em inglês
4. Testes de componente para a tabela e para o menu
5. Conferir no celular, abaixo de 720px

| Plano | Preço | Para quem |
| --- | --- | --- |
| Básico | R$ 29 | quem está começando |
| Equipe | R$ 89 | times pequenos |
| Empresa | sob consulta | quem precisa de contrato |

## Fora do escopo

Mudar o tema ou o checkout. Referência do desenho: [guia de marca](https://example.com/marca).`;

export const LANDING_REVISION = `## Pedido seu na versão anterior

- [x] guardar os preços num só arquivo
- [ ] revisar o texto com o time de vendas`;
