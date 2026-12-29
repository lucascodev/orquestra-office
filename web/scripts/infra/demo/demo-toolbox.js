const agent = (name, description, origin, from) => ({ kind: "agent", name, description, origin, from });
const skill = (name, description, origin, from) => ({ kind: "skill", name, description, origin, from });

const SHARED = [
  agent("code-reviewer", "Revisa o diff contra a spec e aponta o que quebra. Use antes do merge ou quando pedirem uma segunda leitura.", "user", ".claude/agents"),
  agent("test-engineer", "Escreve e roda os testes da história. Use depois de implementar ou quando um teste falha às vezes.", "user", ".claude/agents"),
  agent("tech-writer", "Atualiza o guia e o changelog. Use quando o comportamento que a pessoa vê mudou.", "user", ".claude/agents"),
  agent("debugger", "Procura a causa de um defeito antes de corrigir.", "user", ".codex/agents"),
  skill("revisar-pr", "Revisa uma pull request e monta os comentários. Use quando pedirem \"revisa a PR\" ou colarem o link de uma.", "user", ".claude/skills"),
  skill("escrever-spec", "Transforma um pedido em história com critérios que dá para provar. Use antes de começar algo que passe de um dia.", "user", ".claude/skills"),
  skill("changelog", "Escreve a entrada do changelog a partir dos commits.", "user", ".agents/skills"),
  agent("memorialista", "Revisa a sessão e cuida da memória do projeto. Use ao fim de uma tarefa grande.", "plugin", "orquestra-office"),
  skill("memoria", "Quando lembrar, salvar e esquecer.", "plugin", "orquestra-office"),
  skill("passar-o-bastao", "Deixa na memória uma passagem para a próxima sessão. Use antes de parar no meio de uma tarefa.", "plugin", "orquestra-office"),
  skill("design-para-codigo", "Do design ao código e de volta. Use quando houver um link do arquivo de design.", "plugin", "figma"),
];

const OF_PROJECT = [
  agent("frontend-engineer", "Constrói as telas do projeto com todos os estados. Use para história que é só de tela.", "project", ".claude/agents"),
  agent("backend-engineer", "Cuida da regra de negócio e da API. Use para história sem tela.", "project", ".claude/agents"),
  skill("deploy", "Publica a versão no ambiente de testes. Use quando a tag da versão estiver criada.", "project", ".claude/skills"),
];

export function demoToolbox(projects, now) {
  return {
    shared: { updatedAt: now, items: SHARED.map((item) => ({ ...item })) },
    projects: Object.values(projects).map(({ key, name }) => ({ key, name, updatedAt: now, items: OF_PROJECT.map((item) => ({ ...item })) })),
  };
}
