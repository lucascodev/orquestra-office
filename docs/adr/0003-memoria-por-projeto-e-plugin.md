# ADR 0003: Memória por projeto e plugin do escritório

- Status: Aceito em 14/12/2026, com o item 7 acrescentado em 27/12/2026
- Data: 2026-12-14
- Relacionados: ADR 0001 (camadas), ADR 0002 (respostas assinadas e token de atividade)

## Contexto

Cada sessão do Claude Code começava sem saber o que as sessões anteriores do mesmo projeto decidiram. O escritório já vê todas as sessões de cada projeto, de todos os worktrees, e já tinha um plugin (`mod/orquestra-office`) instalado no escopo do usuário, que só entregava mensagens no meio do turno. A ideia era o escritório guardar uma memória por projeto, entregá-la às sessões, deixar os agentes gravarem nela e mostrar tudo numa tela em forma de cérebro, além de permitir instalar outros plugins pela página.

## Decisão

1. **A memória é por projeto.** A chave é a mesma das ilhas: a pasta principal do repositório, então todos os worktrees de um projeto compartilham uma memória. Uma nota tem título, texto, tags, se está fixada, quem escreveu (agente ou pessoa) e datas. Um título repetido no mesmo projeto substitui a nota anterior.
2. **O coletor guarda a memória** em `/data/memory.json`, no mesmo volume do estado e com a mesma escrita atômica, só do dono. Os limites são 120 caracteres no título, 4 000 no texto, 8 tags e 300 notas por projeto. O texto passa pela mesma máscara de segredos do resto do coletor.
3. **A entrega acontece no hook global de SessionStart, com resposta assinada.** O `office-session-start.mjs` pede a memória a `/hooks/claude/memory` com HMAC e só imprime `additionalContext` se a resposta vier assinada com o segredo da máquina. A entrega fica no hook global, e não no plugin, por três motivos:
   - vale para as sessões abertas no terminal também;
   - precisa do segredo;
   - o plugin instalado é copiado para o cache do Claude Code e não alcança `hooks/lib`.

   O texto fica abaixo de 9 500 caracteres: vêm primeiro as fixadas, depois as mais recentes, e só notas inteiras.
4. **O plugin é autossuficiente.** Ele traz:
   - um servidor MCP por stdio, sem dependências, com as ferramentas `memoria_buscar`, `memoria_salvar` e `memoria_esquecer`;
   - as skills `memoria` e `passar-o-bastao`;
   - o agente `memorialista`;
   - o mod de mensagens, que já existia.

   O servidor fala com `/mod/memory/*` usando o token de atividade, como o mod já fazia com a caixa de entrada. Ele acha o projeto pela pasta da sessão, subindo até o repositório principal com o git, com a mesma proteção do hook contra um `git.exe` plantado no Windows.
5. **O grafo é montado na página.** O coletor entrega as notas e o nome de cada projeto, e a página monta o grafo e o layout de forças. Desenhar é papel da página, e o modo demo, que não tem coletor, usa o mesmo código.
6. **O executor carrega o plugin do repositório com `--plugin-dir` só quando ele não está instalado**, para não rodar as ferramentas duas vezes. Ele também lista, busca, instala, liga e desliga plugins e adiciona marketplaces, sempre pelos próprios comandos `claude plugin`, com `execFile` sem shell, só com ids e origens validados:
   - o id e o repositório começam com letra, número ou sublinhado;
   - só vale o que o catálogo lista;
   - o marketplace vem do GitHub ou de https, nunca do disco.
7. **O que o Claude Code lembra por conta própria aparece junto, só para leitura.** Ele guarda notas em `~/.claude/projects/<projeto>/memory`, pasta que o Compose já monta só para leitura. O coletor lê essas notas, mascara os segredos, acha o projeto pela pasta de trabalho anotada nos registros das sessões e as mostra na tela **Memória** e na busca do agente. Elas não são copiadas para o `memory.json` nem entregues no início da sessão, porque o Claude Code já as entrega.

## Riscos e mitigação

- **Uma nota pode tentar dar ordens ao modelo.** Quem escreve uma nota é você, um agente ou um processo da máquina com o token de atividade, e ela chega a toda sessão do projeto. Mitigações:
  - a entrega diz que as notas são informação, não ordens;
  - a página mostra quem escreveu cada nota;
  - qualquer nota pode ser corrigida ou esquecida na tela **Memória**;
  - a skill orienta o agente a seguir o pedido atual quando ele contradiz uma nota.
- **Um processo na porta 8420 no lugar do coletor** não consegue escrever no contexto, porque a entrega exige resposta assinada.
- **Um plugin instalado pela página roda código na máquina.** A tela avisa isso, só instala o que os marketplaces do usuário listam e exige o token do executor, que só a página pareada consegue.

## Consequências

- O instalador dos hooks passa a escrever `--secret-file` também no comando de SessionStart. Uma instalação antiga continua funcionando, só sem a memória, até ser refeita.
- O plugin vai para a versão 0.2.0. Para que ele valha em todas as sessões, inclusive no terminal, é preciso rodar de novo `node hooks/install-claude-mod.mjs`, que atualiza o marketplace e reinstala.
