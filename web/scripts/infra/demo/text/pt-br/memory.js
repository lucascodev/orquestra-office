export const DEMO_NOTES = {
  layers: ["Arquitetura em camadas", "Domínio não importa Node nem HTTP. Cada contexto tem domain, application e infra; o teste de arquitetura barra o resto. Ver [[Testes sem dependências]].", ["arquitetura"]],
  tests: ["Testes sem dependências", "Tudo roda com node --test, sem npm. Coletor e executor com npm test na pasta; página e hooks com node --test direto.", ["testes"]],
  hooks: ["Hooks no Windows", "O git é chamado com NoDefaultCurrentDirectoryInExePath=1, senão um git.exe plantado no projeto roda. Ver [[Arquitetura em camadas]].", ["hooks", "seguranca"]],
  commits: ["Commits", "Em português, tipo(escopo): descrição, um por parte lógica e sem coautor.", ["git"]],
  language: ["Responder em português", "Toda conversa e todo texto de tela em pt-BR; nomes no código em inglês.\n\n**Por quê:** o time lê em português.\n\n**Como aplicar:** vale também para as mensagens de [[Commits]].", []],
  release: ["Fila de publicação", "A versão nova sai na sexta, depois que a CI passar:\n\n1. etiqueta\n2. notas da versão\n3. página do projeto", []],
  orders: ["Painel de pedidos", "O painel de acompanhamento fica no endereço `/admin/pedidos`. Os números batem com [[Banco]].", []],
  checkout: ["Checkout com Stripe", "O webhook confere a assinatura antes de tudo; o segredo fica no cofre da staging. Ver [[Deploy da staging]].", ["pagamento", "seguranca"]],
  staging: ["Deploy da staging", "make deploy-staging, depois as migrações com npx prisma migrate deploy. Nunca rodar a migração antes do deploy.", ["deploy"]],
  database: ["Banco", "Postgres 16. Índice parcial em pedidos abertos; não trocar por índice comum sem medir.", ["banco"]],
  physics: ["Física", "Rapier, passo fixo de 1/60. A física própria foi descartada por causa do determinismo nas repetições.", ["fisica"]],
  targets: ["Plataformas", "Web e desktop. O celular fica para depois do protótipo. Ver [[Física]].", ["escopo"]],
};
