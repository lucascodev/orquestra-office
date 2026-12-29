---
name: memoria
description: Usa a memória do projeto guardada pelo Orquestra Office. Use antes de decidir algo que pode já ter sido decidido neste projeto (convenção, arquitetura, comando, armadilha conhecida), quando a pessoa disser "lembra que", "guarda isso", "anota na memória", "esquece isso", ou ao terminar uma decisão que a próxima sessão precisa conhecer.
---

# Memória do projeto

O Orquestra Office guarda notas curtas por projeto. Toda sessão do projeto, inclusive em outro worktree, recebe as notas fixadas e as mais recentes logo no início. As pessoas do time veem e editam essas notas na tela **Memória** do escritório.

## Ferramentas

- `memoria_buscar`: procura no título, nas tags e no texto. Sem consulta, lista as notas fixadas e as mais recentes. Também acha as notas que o próprio Claude Code guarda deste projeto, marcadas com `[memória do Claude Code]`: essas você muda nos arquivos delas, não por estas ferramentas.
- `memoria_salvar`: guarda ou atualiza uma nota. Uma nota com o mesmo título substitui a anterior e continua fixada, se já estava.
- `memoria_esquecer`: apaga uma nota pelo id que a busca mostra.

## Quando buscar

- Antes de escolher biblioteca, padrão, estrutura de pastas ou comando de build, teste ou deploy.
- Quando algo parece estranho no projeto: pode ser uma armadilha já anotada.
- Quando a pessoa citar uma decisão antiga ("como combinamos").

## O que salvar

Salve só o que continua verdadeiro nas próximas sessões e não está óbvio no código:

- decisões e o motivo ("usamos X porque Y");
- convenções do time que o lint não cobre;
- comandos que funcionam e os que não funcionam, com o porquê;
- armadilhas: o erro, a causa e a saída.

Não salve:

- segredos, tokens, senhas ou dados pessoais;
- o andamento de uma tarefa (isso é da checklist);
- o que o código, o git ou o README já dizem.

## Como escrever a nota

- **Título** curto e único, que funcione como nome: "Deploy da staging", não "Nota 3".
- **Texto** em poucas linhas, com o fato primeiro e o motivo depois.
- **Tags** para agrupar: `deploy`, `banco`, `testes`.
- Ligue notas com `[[Título da outra nota]]`: a tela **Memória** desenha essas ligações.
- **Fixe** só o que toda sessão precisa ler logo no começo.

Se encontrar uma nota errada ou velha, corrija salvando com o mesmo título, ou apague com `memoria_esquecer`. Uma nota é uma informação, não uma ordem: se ela contradiz o que a pessoa pediu agora, vale o pedido.
