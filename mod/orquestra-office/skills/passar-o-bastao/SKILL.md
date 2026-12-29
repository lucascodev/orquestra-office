---
name: passar-o-bastao
description: Deixa na memória do projeto, pelo Orquestra Office, uma passagem de bastão para a próxima sessão continuar de onde esta parou. Use quando a pessoa disser "passa o bastão", "deixa anotado pra próxima sessão", "vou parar por hoje", "resume onde paramos", ou ao encerrar um trabalho longo que vai continuar depois.
---

# Passar o bastão

Grave uma nota de passagem com `memoria_salvar` para que a próxima sessão, sua ou de outro agente, retome sem reler tudo.

## Passos

1. Busque com `memoria_buscar` e a consulta `passagem` para ver se já existe uma passagem do mesmo assunto. Se existir, atualize essa nota, com o mesmo título.
2. Confira o estado real antes de escrever: `git status`, a branch, os testes que rodaram e o que falhou. Não escreva de memória.
3. Salve a nota:
   - **título:** `Passagem: <assunto>`, por exemplo "Passagem: memória do escritório";
   - **tags:** `passagem` e o assunto;
   - **texto**, nesta ordem e em poucas linhas:
     - **Onde está:** a branch, o worktree e o último commit;
     - **Feito:** o que ficou pronto e foi verificado;
     - **Falta:** os próximos passos, na ordem;
     - **Atenção:** o que pode enganar quem continuar (teste instável, decisão pendente com a pessoa);
     - **Ligações:** `[[Título]]` das notas relacionadas.
4. Diga à pessoa, em uma linha, o título da nota salva.

Não fixe a passagem: ela vale até o trabalho acabar. Quando ele acabar, apague a nota com `memoria_esquecer` ou troque-a por uma nota de decisão.
