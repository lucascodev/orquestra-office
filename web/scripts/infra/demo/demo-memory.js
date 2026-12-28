const MIN = 60_000;
const ORQUESTRA = "c:/projetos/orquestra";
const STORE = "c:/projetos/loja-online";
const PLATFORMER = "c:/projetos/jogo-de-plataforma";
const PROJECT_NAMES = { [ORQUESTRA]: "orquestra", [STORE]: "loja-online", [PLATFORMER]: "jogo-de-plataforma" };

const SAMPLE = [
  [ORQUESTRA, "Arquitetura em camadas", "Domínio não importa Node nem HTTP. Cada contexto tem domain, application e infra; o teste de arquitetura barra o resto. Ver [[Testes sem dependências]].", ["arquitetura"], true, "person"],
  [ORQUESTRA, "Testes sem dependências", "Tudo roda com node --test, sem npm. Coletor e executor com npm test na pasta; página e hooks com node --test direto.", ["testes"], false, "agent"],
  [ORQUESTRA, "Hooks no Windows", "O git é chamado com NoDefaultCurrentDirectoryInExePath=1, senão um git.exe plantado no projeto roda. Ver [[Arquitetura em camadas]].", ["hooks", "seguranca"], false, "agent"],
  [ORQUESTRA, "Commits", "Em português, tipo(escopo): descrição, um por parte lógica e sem coautor.", ["git"], true, "person"],
  [ORQUESTRA, "Responder em português", "Toda conversa e todo texto de tela em pt-BR; nomes no código em inglês.\n\n**Por quê:** o time lê em português.\n\n**Como aplicar:** vale também para as mensagens de [[Commits]].", [], false, "claude", "feedback"],
  [ORQUESTRA, "Fila de publicação", "A versão nova sai na sexta, depois que a CI passar:\n\n1. etiqueta\n2. notas da versão\n3. página do projeto", [], false, "claude", "project"],
  [STORE, "Painel de pedidos", "O painel de acompanhamento fica no endereço `/admin/pedidos`. Os números batem com [[Banco]].", [], false, "claude", "reference"],
  [STORE, "Checkout com Stripe", "O webhook confere a assinatura antes de tudo; o segredo fica no cofre da staging. Ver [[Deploy da staging]].", ["pagamento", "seguranca"], false, "agent"],
  [STORE, "Deploy da staging", "make deploy-staging, depois as migrações com npx prisma migrate deploy. Nunca rodar a migração antes do deploy.", ["deploy"], true, "agent"],
  [STORE, "Banco", "Postgres 16. Índice parcial em pedidos abertos; não trocar por índice comum sem medir.", ["banco"], false, "person"],
  [PLATFORMER, "Física", "Rapier, passo fixo de 1/60. A física própria foi descartada por causa do determinismo nas repetições.", ["fisica"], true, "agent"],
  [PLATFORMER, "Plataformas", "Web e desktop. O celular fica para depois do protótipo. Ver [[Física]].", ["escopo"], false, "person"],
];

let nextId = 0;

/** The demo's memory: a few notes in three projects, kept in the page and changed like the collector's. */
export function createDemoMemory(now = Date.now()) {
  let notes = SAMPLE.map(([projectKey, title, text, tags, isPinned, source, kind = null], index) => ({
    id: `demo-note-${(nextId += 1)}`, projectKey, title, text, tags, isPinned, source, kind, author: null, createdAt: now - (index + 1) * 40 * MIN, updatedAt: now - (index + 1) * 40 * MIN,
  }));
  let version = 1;

  const counts = () => notes.reduce((all, note) => ({ ...all, [note.projectKey]: (all[note.projectKey] ?? 0) + 1 }), {});

  return {
    view: () => ({ counts: counts(), version }),
    load: () => ({ notes: notes.map((note) => ({ ...note, tags: [...note.tags] })), projectNames: { ...PROJECT_NAMES } }),
    save(projectKey, { id = null, title, text, tags = [], isPinned }) {
      if (!String(title ?? "").trim() || !String(text ?? "").trim()) return { error: "invalid" };
      const existing = id ? notes.find((note) => note.id === id) : null;
      const note = { ...(existing ?? { id: `demo-note-${(nextId += 1)}`, projectKey, source: "person", kind: null, author: null, createdAt: Date.now() }), title: title.trim(), text: text.trim(), tags, isPinned: isPinned === true, updatedAt: Date.now() };
      notes = existing ? notes.map((item) => (item.id === id ? note : item)) : [...notes, note];
      version += 1;
      return { note };
    },
    forget(id) {
      const before = notes.length;
      notes = notes.filter((note) => note.id !== id);
      version += 1;
      return notes.length < before;
    },
  };
}
