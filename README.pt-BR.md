[English](README.md) | **Português (Brasil)**

# Orquestra Office

Um escritório em pixel art para os seus agentes de código: cada sessão do Claude Code e do Codex ganha uma mesa, mostra o que está fazendo e espera a sua resposta no navegador, em vez do terminal.

[![CI](https://github.com/lucascodev/orquestra-office/actions/workflows/ci.yml/badge.svg)](https://github.com/lucascodev/orquestra-office/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Node 22 ou mais novo](https://img.shields.io/badge/node-%E2%89%A5%2022-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![Sem dependências npm](https://img.shields.io/badge/npm%20dependencies-zero-brightgreen.svg)](CONTRIBUTING.pt-BR.md#sem-dependências-npm)
[![Demo ao vivo](https://img.shields.io/badge/live%20demo-open-e8936a.svg)](https://lucascodev.github.io/orquestra-office/demo/?modo=demo&idioma=pt-br)

<p align="center">
  <a href="https://lucascodev.github.io/orquestra-office/demo/?modo=demo&idioma=pt-br">
    <img src="docs/images/sede.gif" width="920" alt="A Sede em modo demo: agentes digitando nas mesas, indo para a copa e levantando a mão num pedido de permissão">
  </a>
  <br>
  <sub><a href="https://lucascodev.github.io/orquestra-office/demo/?modo=demo&idioma=pt-br">Abrir a demo ao vivo</a> (dados de exemplo, nada a instalar) · <a href="https://lucascodev.github.io/orquestra-office/">Página do projeto</a></sub>
</p>

> A tela do escritório fala português e inglês. Ela segue o idioma do navegador, e um botão na página troca.

## O que dá para fazer

Cada pasta de projeto ganha uma ilha de mesas na Sede, um prédio térreo aberto visto de cima. Cada sessão senta numa mesa, os subagentes sentam ao lado dela, e o boneco mostra o que está acontecendo: digitando, lendo, pedindo sua permissão, esperando você, em pausa ou parado com um erro.

| No escritório | Claude Code | Codex |
|---|---|---|
| Boneco e ilha por projeto | sim | sim |
| Atividade ao vivo | sim | só o fim de cada turno |
| Aprovar ou recusar um pedido de permissão | sim | não |
| Responder perguntas do agente | sim | não |
| Memória por projeto, entregue a cada sessão e vista como um cérebro | sim | não |
| Mandar mensagens | sim: na hora nas sessões abertas pelo escritório, no fim do turno nas demais | não |
| Terminal ao vivo, interromper e encerrar a sessão | sim, nas sessões abertas pelo escritório | não |
| Histórico da sessão | sim, somente leitura | não |
| Uso do plano de 5 h e semanal | sim | não |
| Tokens e custo do dia | sim | não |
| Checklist, plano e testes na ficha e no mapa | sim | não |

Clique num boneco, ou no nome dele na ficha da ilha ou na busca (`Ctrl K`, `Cmd K` no Mac), para abrir a ficha do agente, na gaveta à direita do mapa. É nela que ficam as opções de resposta, a caixa de mensagem e o histórico. Os pedidos de permissão aparecem também no alerta de permissão no alto da tela, com **Permitir** e **Negar**.

A ficha do agente tem cinco abas: **Agora**, com o status, o terminal e a caixa de mensagem; **Tarefas**, com a checklist do agente; **Plano**, com o plano que ele propôs; **Testes**, com cada rodada de testes e as falhas pelo nome; e **Mudanças**, com os arquivos que ele alterou e o diff de cada um. O escritório reconhece testes em qualquer linguagem, do jest e do pytest ao `go test`, `cargo test` e `dotnet test`, e mostra um sinal em cima do boneco: ⚗ enquanto os testes rodam, depois ✓ ou ✕ com a contagem. Quando o agente termina um plano, o alerta de permissão mostra o plano, e só um clique aprova.

<table>
  <tr>
    <td width="50%"><img src="docs/images/sede-overview.png" width="420" alt="A Sede inteira, com cinco ilhas de projeto e as áreas comuns"><br><sub>A Sede inteira: uma ilha por projeto, com as áreas comuns em volta.</sub></td>
    <td width="50%"><img src="docs/images/agent-drawer.png" width="420" alt="Ficha do agente aberta na gaveta, com o terminal ao vivo e a caixa de mensagem"><br><sub>Ficha do agente: status, terminal ao vivo e caixa de mensagem.</sub></td>
  </tr>
  <tr>
    <td><img src="docs/images/island-sheet.png" width="420" alt="Ficha da ilha com quem está nela, os números do dia e a escolha do tema"><br><sub>Ficha da ilha: quem senta nela, os números do dia e o tema da ilha.</sub></td>
    <td><img src="docs/images/search.png" width="420" alt="Busca listando os agentes por projeto, com quem precisa de você primeiro"><br><sub>A busca encontra agentes, salas e ações, com quem precisa de você primeiro.</sub></td>
  </tr>
  <tr>
    <td><img src="docs/images/permission-alert.png" width="420" alt="Alerta de permissão de um comando, com Negar, Permitir e Decidir no terminal"><br><sub>Alerta de permissão: <b>Permitir</b>, <b>Negar</b> ou <b>Decidir no terminal</b>.</sub></td>
    <td><img src="docs/images/mobile.png" width="420" alt="O escritório em duas telas de celular: o mapa com o alerta e a folha de baixo com as salas"><br><sub>No celular, o mapa ocupa a tela e os painéis vão para uma folha de baixo.</sub></td>
  </tr>
  <tr>
    <td><img src="docs/images/tests-tab.png" width="420" alt="Ficha do agente na aba Testes, com testes rodando, a última rodada com 2 falhas pelo nome e os arquivos de teste da sessão"><br><sub>Aba <b>Testes</b>: a rodada em andamento, a última rodada com cada falha e os arquivos de teste.</sub></td>
    <td><img src="docs/images/work-tags.png" width="420" alt="Bonecos no mapa com os cinco sinais em cima: um rodando testes, um com testes que acabaram de passar, um com testes que falharam, um escrevendo teste e um com a checklist em 4/7, ao lado da legenda"><br><sub>Sinais em cima dos bonecos: ⚗ testando, ✓ passaram, ✕ falharam, ✎ escrevendo teste e ☰ checklist.</sub></td>
  </tr>
</table>

O [guia de uso](docs/guia.md) cobre o resto: como os bonecos se comportam, o terminal da ficha, aprovar e responder, checklist, plano e testes, mensagens, o executor, e uso e custo.

## Como funciona

```mermaid
flowchart LR
  claude["Claude Code"]
  codex["Codex"]
  collector["Coletor no Docker<br/>127.0.0.1:8420"]
  page["Página: a Sede<br/>só navegadores pareados"]
  runner["Executor, opcional<br/>127.0.0.1:8421"]
  claude -->|"hooks: curl e decisões assinadas"| collector
  codex -->|"notify no fim de cada turno"| collector
  collector -->|"página, estado ao vivo e decisões"| page
  page -->|"token de um desafio assinado pelo coletor"| runner
  runner -->|"abre e conduz sessões"| claude
```

- **Coletor.** Um servidor Node pequeno, sem dependências, que roda no Docker em `http://127.0.0.1:8420`. Ele recebe os eventos, guarda o estado e serve a página.
- **Hooks do Claude Code.** O instalador grava os hooks no `~/.claude/settings.json`, então eles valem para todos os projetos. A atividade vai pelo `curl` do sistema, em segundo plano, sem atrasar as ferramentas. Pedidos de permissão, perguntas e o fim do turno passam por `hooks/office-decision.mjs`, que assina o pedido e só aceita uma resposta assinada pelo coletor. A linha de status do escritório (`hooks/office-statusline.mjs`) repassa ao coletor o uso do plano, os tokens e o custo.
- **Notify do Codex.** O Codex avisa o fim de cada turno pelo `notify` do `~/.codex/config.toml`. É só isso que o Codex avisa, então ele aparece com menos detalhe que o Claude Code.
- **Executor.** Opcional. Um processo Node pequeno que roda na sua máquina, fora do Docker, e abre sessões do Claude Code pelo escritório. Só essas sessões têm terminal ao vivo, mensagem na hora, **Interromper** e **Encerrar sessão**. O `node orquestra.mjs` já o liga.
- **Página.** A Sede, em HTML, CSS e módulos ES, sem etapa de build. Cada navegador que abre a página precisa estar [pareado](#parear-o-navegador).

Hooks, coletor e executor se reconhecem por um segredo que o instalador cria em `~/.orquestra-office/secret`.

O projeto é a pasta onde a sessão começou. Uma sessão aberta num worktree do git entra na ilha do repositório principal.

## Instalar

> Um pacote `npx orquestra-office` vem em breve. Por enquanto, o escritório roda a partir de um clone deste repositório, com Docker.

Você precisa de:

- Node 22 ou mais novo;
- Docker com Compose;
- o `curl` do sistema (o Windows 10 1803 ou mais novo já traz `C:\Windows\System32\curl.exe`; no macOS, é o `/usr/bin/curl`);
- Claude Code, Codex ou os dois.

### Pedir ao agente

Cole este texto no Claude Code ou no Codex. Ele confere o que falta, pergunta antes de mexer na sua configuração e para se algo der errado:

```text
Instale o Orquestra Office nesta máquina: https://github.com/lucascodev/orquestra-office

1. Confira se há Git, Node 22 ou mais novo, curl e Docker com Compose, e se o Docker está ligado. Se faltar algo, diga o que falta e pare. Não instale programas por conta própria.
2. Pergunte em que pasta clonar, clone e leia a seção "Instalar" do README.pt-BR.md.
3. O instalador muda ~/.claude/settings.json (Claude Code) e ~/.codex/config.toml (Codex), com backup, e só os das ferramentas que eu uso. Diga o que vai mudar e espere a minha confirmação.
4. Na pasta clonada, rode node orquestra.mjs. Ele instala os hooks, sobe o coletor no Docker, liga o executor e abre o escritório já pareado no meu navegador.
5. Pergunte se quero que o executor ligue junto com o computador. Se eu quiser, rode node orquestra.mjs autostart.
6. No fim, rode node orquestra.mjs status, diga o que foi instalado e como remover (node orquestra.mjs uninstall), e lembre que só as sessões novas aparecem no escritório.

Se um comando falhar, pare e mostre o erro. Não leia nem mostre os arquivos de ~/.orquestra-office.
```

### Instalar pelo terminal

Os comandos são os mesmos no PowerShell e no bash:

```bash
git clone https://github.com/lucascodev/orquestra-office.git
cd orquestra-office
node orquestra.mjs
```

O último comando faz tudo: instala os hooks do Claude Code e do Codex, só do que você usa, sobe o coletor no Docker, liga o executor em segundo plano e abre o escritório, já pareado, em `http://orquestra.localhost:8420`. Se o Docker estiver desligado, ele avisa e não muda nada.

| Comando | O que faz |
|---|---|
| `node orquestra.mjs` | instala, liga tudo e abre o escritório; pode rodar de novo quando quiser |
| `node orquestra.mjs autostart` | faz o executor ligar junto com o computador; `autostart off` desfaz |
| `node orquestra.mjs status` | diz o que está ligado |
| `node orquestra.mjs runner` | liga só o executor |
| `node orquestra.mjs stop` | para o coletor e o executor |
| `node orquestra.mjs uninstall` | [desinstala](#desinstalar) |

- As sessões do Claude Code e do Codex abertas **depois** da instalação aparecem sozinhas.
- **Depois de reiniciar o computador**, o coletor volta junto com o Docker. O executor só volta sozinho com o `autostart`, que o põe nos itens de inicialização do seu usuário, sem pedir administrador.
- **Por que o executor fica fora do Docker?** Ele abre o Claude Code nas suas pastas e com o seu login, e um container não alcança nenhum dos dois. Sem ele o escritório funciona, mas sem terminal ao vivo, mensagem na hora e **Nova sessão**.
- O registro do executor fica em `~/.orquestra-office/runner.log`.
- O container só observa: roda com usuário sem privilégios, sistema de arquivos só leitura, sem capabilities do Linux e sem como ganhar privilégios. Só grava no volume `office-data` e em `~/.orquestra-office/attachments`, e só lê `~/.claude/projects` da sua máquina. A checagem de saúde (`/health`) faz o `docker ps` mostrar o container como unhealthy quando ele para de responder.

Para atualizar, rode `git pull`, `node orquestra.mjs stop` e `node orquestra.mjs`. O `stop` encerra as sessões que o escritório abriu; as do terminal continuam.

Cada parte também roda sozinha: `node hooks/install-claude-hooks.mjs`, `node hooks/install-codex-notify.mjs`, `docker compose up -d --build`, `node runner/src/main.js` e `node hooks/open-office.mjs`, nessa ordem. Os instaladores vêm primeiro porque criam o `~/.orquestra-office/secret`, que o `compose.yaml` monta no container.

Os instaladores só mexem no que o escritório gravou e anotam isso em `orquestra-office.json`, na mesma pasta do arquivo de configuração. Eles podem rodar de novo sem duplicar nada. Antes de gravar, fazem backup do arquivo e guardam os três backups mais recentes. O backup é uma cópia inteira: se o `env` do seu `settings.json` tiver tokens ou senhas, o backup também terá. O [guia de uso](docs/guia.md#como-os-instaladores-mexem-na-sua-configuração) traz os detalhes: backup, gravação atômica, endereço do escritório e segredo.

## Parear o navegador

Cada navegador precisa de um cookie de pareamento para ver ou decidir qualquer coisa. O cookie vale 90 dias e é renovado sempre que a página carrega. Sem ele, a página mostra "Este navegador não está pareado".

- **Neste computador.** Rode `node hooks/open-office.mjs` na pasta do escritório. Ele pede ao coletor um desafio de uso único, que vale 30 segundos, e depois um código de pareamento, com um pedido assinado pelo segredo. Em seguida, abre o escritório já pareado no navegador padrão, em `http://orquestra.localhost:8420`. Para outro navegador, copie o endereço que o comando mostra; ele vale uma vez, por 2 minutos.
- **O endereço.** `orquestra.localhost` é sempre esta máquina: Chrome, Edge e Firefox já conhecem o nome, sem mexer no arquivo `hosts`. O navegador pode procurá-lo em `127.0.0.1` ou em `::1`, então o Compose publica a porta nos dois, e nenhum outro processo consegue atender em um deles. O comando só usa o nome quando o seu escritório responde nos dois; se não, abre em `http://127.0.0.1:8420`, que continua valendo. É o que acontece também no Safari de um macOS que não conhece o nome.
- **Um pareamento por endereço.** O cookie e as preferências da página valem só para o endereço em que foram gravados. Quem já usava `127.0.0.1` continua pareado nele e pareia de novo no nome.
- **Sem IPv6.** Se o Docker não conseguir publicar em `::1`, escreva `OFFICE_IPV6_LOOPBACK=127.0.0.2` no `.env` da pasta do escritório e suba de novo. O escritório passa a abrir em `127.0.0.1`.
- **Em outro aparelho.** Num navegador já pareado, clique em **Aparelhos** e depois em **Parear aparelho**. Leia o QR com o outro aparelho ou abra o link nele. Também vale uma vez, por 2 minutos.
- **Revogar.** Em **Aparelhos**, **Revogar** desconecta o aparelho na hora, e **Sair deste** desconecta o navegador atual.
- **Girar o segredo.** `node hooks/install-claude-hooks.mjs --rotate-secret` é o botão de pânico: invalida todos os aparelhos pareados, os tokens do executor e qualquer hook com o segredo antigo. Depois, rode `docker compose restart office`, porque o arquivo montado não muda dentro de um container que já está rodando.

## Plugin do escritório: memória, skills e mensagens no meio do turno (opcional)

O plugin do escritório dá ao agente as ferramentas de memória do projeto (`memoria_buscar`, `memoria_salvar` e `memoria_esquecer`), as skills `/orquestra-office:memoria` e `/orquestra-office:passar-o-bastao` e o agente `memorialista`. Ele também entrega as mensagens no meio do turno.

Sem nada a mais, uma mensagem que você manda para uma sessão aberta no terminal ou no VS Code espera o fim do turno do agente: quem entrega é o hook de Stop. O mod do escritório para o Claude Code entrega na hora, dentro do turno em andamento, e roda os comandos `/` que você manda, então o campo de mensagem consegue trocar o modelo (`/model`) e o esforço (`/effort`) da sessão.

```bash
node hooks/install-claude-mod.mjs           # instala para o seu usuário (Claude Code 2.1.287 ou mais novo)
node hooks/install-claude-mod.mjs --remove  # tira
```

Rode o instalador de novo depois de atualizar o repositório: ele atualiza o marketplace e o plugin. O plugin fica em `mod/orquestra-office`, e este repositório é o marketplace dele. A memória é entregue no início da sessão pelos hooks, mesmo sem o plugin; o plugin é o que deixa o agente buscar e gravar notas. Em cada sessão interativa ele pergunta ao coletor em `127.0.0.1:8420`, a cada 2 segundos, pelas mensagens que esperam aquela sessão, com o mesmo token de atividade dos hooks, lido de `~/.orquestra-office/activity.header`. Com o escritório fechado, ele segue perguntando em silêncio e a sessão continua normal. Sessões abertas antes da instalação seguem do jeito antigo até serem fechadas.

## Desinstalar

```bash
node orquestra.mjs uninstall
```

O comando para o executor, tira-o da inicialização, remove os hooks e derruba o coletor. Ele tira das suas configurações só o que o escritório gravou e não cria nada se o arquivo de configuração não existir. Em `orquestra-office.json`, a anotação do Codex é apagada e a do Claude fica vazia, para que uma instalação seguinte não confunda um script ou um `curl` seu com um hook antigo do escritório. O `docker compose down -v` apaga também o volume `office-data`.

O segredo fica onde está. Para apagá-lo, remova a pasta `~/.orquestra-office`:

```powershell
Remove-Item -Recurse "$HOME\.orquestra-office"
```

```bash
rm -r ~/.orquestra-office
```

Se o container estiver parado, a atividade se perde sem aviso, as decisões voltam para o terminal e o Claude Code continua normalmente.

## Atualizar de uma versão com hooks `http`

As versões anteriores usavam hooks do tipo `http`. Eles deixam de valer: o coletor novo responde a eles sem efeito, e a página avisa "Há hooks de uma versão antiga neste computador". O aviso some 10 minutos depois do último pedido de um hook antigo. Para migrar:

1. Rode `node hooks/install-claude-hooks.mjs` uma vez para cada pasta de configuração do Claude Code que você usa (com `CLAUDE_CONFIG_DIR` apontando para ela) e `node hooks/install-codex-notify.mjs`. O instalador troca as entradas `http` pelas novas, cria o segredo e avisa que migrou. Se já existe um `~/.orquestra-office/secret` que você não criou com o instalador, ou de que não tem certeza de onde veio, rode o primeiro instalador com `--rotate-secret`: ele troca a chave por uma nova antes de o coletor passar a usá-la.
2. Reconstrua o coletor com `docker compose up -d --build`. Ele lê o segredo de `~/.orquestra-office/secret`; se o arquivo não existir, rode o instalador antes.
3. Rode `node hooks/open-office.mjs` para parear o navegador. Pareie o celular pelo QR em **Aparelhos**.
4. Reinicie o executor, se você usa: pare o que está rodando e ligue de novo com `node orquestra.mjs runner`.

As sessões já abertas continuam com os hooks antigos até serem fechadas.

## O que fica guardado

**No disco** (volume `office-data`), só o necessário para desenhar o escritório: pasta do projeto, id da sessão, nome do subagente, nome da ferramenta, nome do arquivo (sem o caminho), o primeiro termo do comando (por exemplo `cargo`, nunca os argumentos) e os totais de tokens e custo. Dos testes, ficam também os números de cada rodada (passaram, falharam e pulados), o framework e o caminho dos arquivos de teste a partir da pasta do projeto, nunca o comando de teste. Do plano, só a versão, o estado e os horários. Da linha do tempo do dia, só totais por hora: tempo trabalhando, tempo esperando você, quantas vezes você foi chamado e o custo, sem nenhum texto, guardados por 48 horas. Para o resumo de quando você volta, um diário também de 48 horas: o tipo do acontecimento (turno terminado, erro, rodada de testes, pedido a você, sessão encerrada, custo), o horário, o agente, o projeto e os números, sem nenhum texto.

**Memória dos projetos** (`memory.json`, no mesmo volume): o título, o texto, as tags e as datas de cada nota, se ela foi escrita por um agente ou por uma pessoa, e a pasta do projeto. O texto passa pela mesma máscara de segredos do resto do coletor. Apague uma nota na tela **Memória**. As notas que o próprio Claude Code guarda em `~/.claude/projects/<projeto>/memory` também aparecem na tela, com os segredos mascarados; o escritório só as lê e não faz cópia em disco.

**Agentes e skills** (`toolbox.json`, no mesmo volume): o nome e a descrição de cada agente e skill que uma sessão tem à mão, se vem do projeto, da sua pasta de usuário ou de um plugin, e a pasta ou o plugin onde está. As instruções dentro desses arquivos nunca são lidas. Fechar uma sala apaga a lista dela.

**Documentação dos projetos** (`library.json`, no mesmo volume): o caminho, o título e o texto dos arquivos Markdown da raiz de cada projeto e das pastas `docs`, `doc` e `documentation`, inclusive os que o git ignora. O texto passa pela mesma máscara de segredos. Os limites são 300 documentos e 1,5 MB por projeto, 200 KB por documento e 12 milhões de caracteres no total. Fechar uma sala apaga os documentos dela do escritório.

**Aparelhos pareados** (`devices.json`, no mesmo volume): o nome do navegador, o endereço por onde foi aberto, as datas e o hash SHA-256 do cookie, nunca o cookie. Um aparelho sem uso por 30 dias sai da lista.

**Só na memória do coletor**, para o histórico e para você decidir com contexto: o texto dos seus pedidos, os comandos completos, o fim da saída de cada comando, o que o agente escreve entre as ferramentas, a última resposta do agente em cada turno, os relatórios que os subagentes devolvem, as mensagens que os agentes trocam, os pedidos de permissão pendentes, as mensagens na fila, os códigos de pareamento ainda não usados, a checklist do agente, o texto do plano, as linhas que cada edição mudou nos arquivos e até 10 falhas da última rodada de testes. Nada disso vai para o disco. Quando o container reinicia, o escritório lê de novo o histórico e as mudanças do registro da sessão, montado só para leitura; para isso o estado guarda o caminho do registro de cada sessão, dentro de `~/.claude/projects`. O histórico guarda no máximo 200 registros por sessão, e as imagens até 96 MB.

**O que o agente escreve entre as ferramentas** vem do registro da sessão. O Compose monta `~/.claude/projects` só para leitura no container (`/claude-projects`) e, a cada hook, o coletor lê só as linhas que a sessão escreveu desde o hook anterior. Ele pega o texto que o agente escreveu para você e deixa de fora o raciocínio, as entradas e os resultados das ferramentas e as suas mensagens. Só abre arquivos abaixo dessa pasta, com o nome que o hook informou. Para desligar, aponte `CLAUDE_PROJECTS_HOST_DIR` no `.env` para uma pasta vazia.

**As conversas recentes de uma pasta**, na tela **Nova sessão**, vêm do executor, que lê na hora o começo e o fim dos registros em `~/.claude/projects` e pega o título, a pasta, o ramo do git e o horário. Sem título, vale o começo da sua última mensagem. O executor mostra isso só à página pareada e não guarda nada.

**A saída dos testes nunca é guardada inteira.** O coletor lê os números e até 10 falhas (nome, local e mensagem, cada um cortado em 300 caracteres) e descarta o resto. Antes de guardar o comando de teste (só em memória), as falhas, o plano ou a checklist, ele mascara tokens, chaves, JWT, credenciais em URL e valores de `password=` ou `token=`. A mesma máscara vale para a saída dos comandos, para as linhas da aba **Mudanças** e para o que o agente escreve entre as ferramentas.

**Na sua pasta pessoal** (`~/.orquestra-office`, criada pelo instalador e legível só pelo seu usuário): `secret`, a chave que hooks, coletor e executor compartilham, e `activity.header`, o cabeçalho com o token de atividade que o `curl` lê. A pasta `attachments` guarda os arquivos que você anexa a uma mensagem (imagens, PDF e arquivos de texto de até 8 MB); a mensagem passa ao agente o caminho de cada arquivo, o agente abre de lá, e o coletor apaga os arquivos com mais de três dias. O token fica num arquivo, e não na linha de comando, porque no macOS e no Linux qualquer usuário vê a linha de comando dos processos.

Por padrão, o coletor só aceita conexões da sua máquina (`127.0.0.1` e `::1`). Todo `/api/*` exige um navegador pareado, e as ações de controle recusam pedidos vindos de outro site aberto no navegador ou sem a origem da própria página.

## Abrir na rede local

Para usar o escritório no celular, publique a porta também no IP da máquina na rede local. Crie um arquivo `.env` na pasta do escritório com esse IP:

```dotenv
OFFICE_LAN_IP=192.168.0.10
```

Depois, suba o coletor com o `compose.lan.yaml`, que acrescenta a porta e libera esse endereço no coletor:

```bash
node orquestra.mjs --lan
```

Pareie o celular pelo QR (**Aparelhos**, **Parear aparelho**, num navegador já pareado). O link do QR já aponta para `http://<OFFICE_LAN_IP>:8420`. Para voltar ao modo só local, rode `node orquestra.mjs` sem o `--lan`.

- Um aparelho da rede que não foi pareado não vê nada: todo `/api/*` responde `401`, também para quem manda `Host: localhost`. As rotas dos hooks exigem o token ou a assinatura.
- Pareado, o aparelho tem controle total: vê as sessões, aprova permissões e manda mensagens. Revogue em **Aparelhos** um aparelho perdido.
- O modo rede é HTTP: quem escuta o tráfego da rede consegue copiar o cookie de um aparelho pareado. Só ligue em rede em que você confia.
- Só páginas pareadas contam como espectador; uma página qualquer aberta na rede não segura pedidos de permissão longe do terminal.
- Se o IP da máquina mudar, atualize `OFFICE_LAN_IP` no `.env` e suba o coletor de novo.
- O executor continua só em `127.0.0.1`. **Nova sessão**, terminal ao vivo, interromper e encerrar não funcionam pelo celular.

## Desenvolvimento

O projeto não tem dependências npm e a página não tem etapa de build. São oito suítes de teste, e o CI roda todas com Node 22 em todo pull request e em todo push na `main`:

```bash
node --test site/test/*.test.mjs
node --test web/test/*.test.js
cd collector
npm test
cd ../runner
npm test
cd ..
node --test hooks/test/*.test.mjs
node --test cli/test/*.test.mjs
node --test mod/orquestra-office/test/*.test.mjs
node --test e2e/test/*.test.mjs
```

O [CONTRIBUTING.pt-BR.md](CONTRIBUTING.pt-BR.md) explica como rodar o escritório localmente com dados de exemplo, a arquitetura em camadas, as regras do código e o formato dos commits.

As bibliotecas do navegador ficam copiadas em `web/vendor`, cada uma com a licença ao lado:

| Biblioteca | Versão | Para quê |
|---|---|---|
| three.js | r187 | a Sede em 3D |
| marked | 18.1.3 | markdown das respostas do agente, dos planos e da documentação |
| DOMPurify | 3.4.17 | limpar o HTML gerado do markdown antes de mostrar |
| highlight.js | 11.12.0 (build ES do `@highlightjs/cdn-assets`) | cores de sintaxe |
| uqr | 0.1.3 (`dist/index.mjs`) | QR para parear outro aparelho; a página desenha o SVG a partir da matriz |

Para atualizar uma delas, baixe o pacote do npm, confira o hash `integrity` do registro e substitua o arquivo em `web/vendor`. O DOMPurify e o uqr vão com a extensão `.js`, porque o servidor do coletor não serve `.mjs`.

O protocolo assinado tem duas cópias, `collector/src/shared/auth/signed-message.js` e `hooks/lib/signed-message.mjs`, porque a pasta `hooks/` precisa continuar copiável sozinha. Os testes das duas usam os mesmos vetores fixos, e uma mudança em só uma delas quebra o teste.

### Landing

A landing fica em `site/`: português em `site/index.html`, inglês em `site/en/index.html`. O `node site/assemble.mjs _site` monta o site publicado, com a landing na raiz e o escritório em modo demo em `demo/`. O workflow `Pages` roda os testes, monta o site e publica a cada push na `main`.

Num fork, troque o repositório e o endereço `https://lucascodev.github.io/orquestra-office/` nas duas páginas e em `web/index.html`. Se sobrar o marcador `OWNER` numa página, a montagem para com erro e o deploy não acontece.

## Segurança

O escritório grava na configuração do Claude Code e do Codex e decide pedidos de permissão em seu nome. Leia a [política de segurança](SECURITY.pt-BR.md) para ver o modelo de ameaça e como relatar uma falha em particular. Não abra issue pública para isso.

## Licença

[MIT](LICENSE).
