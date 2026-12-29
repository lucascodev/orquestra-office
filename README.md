**English** | [Português (Brasil)](README.pt-BR.md)

# Orquestra Office

A pixel-art office for your coding agents: every Claude Code and Codex session gets a desk, shows what it is doing, and waits for your answer in the browser instead of the terminal.

[![CI](https://github.com/lucascodev/orquestra-office/actions/workflows/ci.yml/badge.svg)](https://github.com/lucascodev/orquestra-office/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Node 22 or newer](https://img.shields.io/badge/node-%E2%89%A5%2022-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![Zero npm dependencies](https://img.shields.io/badge/npm%20dependencies-zero-brightgreen.svg)](CONTRIBUTING.md#no-npm-dependencies)
[![Live demo](https://img.shields.io/badge/live%20demo-open-e8936a.svg)](https://lucascodev.github.io/orquestra-office/demo/?modo=demo)

<p align="center">
  <a href="https://lucascodev.github.io/orquestra-office/demo/?modo=demo">
    <img src="docs/images/sede.gif" width="920" alt="The Sede (HQ) in demo mode: agents typing at their desks, walking to the pantry and raising a hand for a permission request">
  </a>
  <br>
  <sub><a href="https://lucascodev.github.io/orquestra-office/demo/?modo=demo">Open the live demo</a> (sample data, nothing to install) · <a href="https://lucascodev.github.io/orquestra-office/en/">Project page</a></sub>
</p>

> The office interface is in Portuguese only. This README names buttons in English with the on-screen label in parentheses, for example Allow (Permitir).

## What you can do

Each project folder gets an island of desks in the Sede (HQ), a single open-plan building seen from above. Each session sits at a desk, its subagents sit next to it, and the character shows what is going on: typing, reading, asking for your permission, waiting for you, on break or stuck on an error.

| In the office | Claude Code | Codex |
|---|---|---|
| Character and island per project | yes | yes |
| Live activity | yes | end of each turn only |
| Approve or deny a permission request | yes | no |
| Answer the agent's questions | yes | no |
| Project memory, handed to every session and drawn as a brain | yes | no |
| Send messages | yes: right away in sessions opened from the office, at the end of the turn in the others | no |
| Live terminal, interrupt and end the session | yes, in sessions opened from the office | no |
| Session history | yes, read-only | no |
| 5-hour and weekly plan usage | yes | no |
| Tokens and cost for the day | yes | no |
| Checklist, plan and tests in the agent sheet and on the map | yes | no |

Click a character, or its name in the island sheet or in search (`Ctrl K`, `Cmd K` on a Mac), to open its agent sheet in the drawer on the right. That is where the answer options, the message box and the history live. Permission requests also show up in the permission alert at the top of the screen, with Allow (Permitir) and Deny (Negar).

The agent sheet has five tabs: Now (Agora), with the status, the terminal and the message box; Tasks (Tarefas), with the agent's checklist; Plan (Plano), with the plan it proposed; Tests (Testes), with every test run and its failures by name; and Changes (Mudanças), with the files it changed and the diff of each one. The office recognizes test runs in any language, from jest and pytest to `go test`, `cargo test` and `dotnet test`, and shows a sign over the character: ⚗ while tests run, then ✓ or ✕ with the count. When the agent finishes a plan, the permission alert shows it, and only a click approves it.

<table>
  <tr>
    <td width="50%"><img src="docs/images/sede-overview.png" width="420" alt="The whole Sede with five project islands and the common areas"><br><sub>The whole Sede: one island per project, with the common areas around them.</sub></td>
    <td width="50%"><img src="docs/images/agent-drawer.png" width="420" alt="Agent sheet open in the drawer, with the live terminal and the message box"><br><sub>Agent sheet: status, live terminal and message box.</sub></td>
  </tr>
  <tr>
    <td><img src="docs/images/island-sheet.png" width="420" alt="Island sheet with the people on the island, today's numbers and the theme picker"><br><sub>Island sheet: who sits there, today's numbers and the island theme.</sub></td>
    <td><img src="docs/images/search.png" width="420" alt="Search listing agents grouped by project, with the ones that need you first"><br><sub>Search finds agents, rooms and actions, with whoever needs you first.</sub></td>
  </tr>
  <tr>
    <td><img src="docs/images/permission-alert.png" width="420" alt="Permission alert for a command, with Deny, Allow and Decide in the terminal"><br><sub>Permission alert: Allow (Permitir), Deny (Negar) or Decide in the terminal (Decidir no terminal).</sub></td>
    <td><img src="docs/images/mobile.png" width="420" alt="The office on two phone screens: the map with the alert, and the bottom sheet with the rooms"><br><sub>On a phone, the map fills the screen and the panels move to a bottom sheet.</sub></td>
  </tr>
  <tr>
    <td><img src="docs/images/tests-tab.png" width="420" alt="Agent sheet on the Tests tab, with tests running, the last run with 2 named failures and the session's test files"><br><sub>Tests (Testes) tab: the run in progress, the last run with each failure and the test files.</sub></td>
    <td><img src="docs/images/work-tags.png" width="420" alt="Characters on the map with the five signs over them: one running tests, one whose tests just passed, one whose tests failed, one writing a test and one with a checklist at 4/7, next to the legend"><br><sub>Signs over the characters: ⚗ testing, ✓ passed, ✕ failed, ✎ writing a test and ☰ checklist.</sub></td>
  </tr>
</table>

The [guide](docs/guide.md) covers the rest: how characters behave, the agent sheet's terminal, approving and answering, checklist, plan and tests, messages, the runner, and usage and cost.

## How it works

```mermaid
flowchart LR
  claude["Claude Code"]
  codex["Codex"]
  collector["Collector in Docker<br/>127.0.0.1:8420"]
  page["Page: the Sede<br/>paired browsers only"]
  runner["Runner, optional<br/>127.0.0.1:8421"]
  claude -->|"hooks: curl and signed decisions"| collector
  codex -->|"notify at the end of each turn"| collector
  collector -->|"page, live state and decisions"| page
  page -->|"token from a challenge signed by the collector"| runner
  runner -->|"opens and drives sessions"| claude
```

- **Collector.** A small Node server with no dependencies, running in Docker on `http://127.0.0.1:8420`. It receives the events, keeps the state and serves the page.
- **Claude Code hooks.** The installer writes them to `~/.claude/settings.json`, so they apply to every project. Activity goes through the system `curl` in the background, without slowing tools down. Permission requests, questions and the end of a turn go through `hooks/office-decision.mjs`, which signs the request and only accepts a reply signed by the collector. The office status line (`hooks/office-statusline.mjs`) passes plan usage, tokens and cost on to the collector.
- **Codex notify hook.** Codex reports the end of each turn through `notify` in `~/.codex/config.toml`. That is all Codex reports, so it shows less detail than Claude Code.
- **Runner.** Optional. A small Node process that runs on your machine, outside Docker, and opens Claude Code sessions from the office. Only those sessions get the live terminal, instant messages, Interrupt (Interromper) and End session (Encerrar sessão). `node orquestra.mjs` already starts it.
- **Page.** The Sede, plain HTML, CSS and ES modules with no build step. Every browser that opens it must be [paired](#pair-your-browser).

Hooks, collector and runner trust each other through a secret that the installer creates in `~/.orquestra-office/secret`.

A project is the folder where the session started. A session opened in a git worktree joins the island of the main repository.

## Install

> An `npx orquestra-office` package is coming soon. For now, the office runs from a clone of this repository, with Docker.

You need:

- Node 22 or newer;
- Docker with Compose;
- the system `curl` (Windows 10 1803 or newer ships `C:\Windows\System32\curl.exe`; on macOS it is `/usr/bin/curl`);
- Claude Code, Codex or both.

### Ask your agent

Paste this into Claude Code or Codex. It checks what is missing, asks before touching your configuration and stops if something goes wrong:

```text
Install Orquestra Office on this machine: https://github.com/lucascodev/orquestra-office

1. Check that Git, Node 22 or newer, curl and Docker with Compose are here, and that Docker is running. If anything is missing, tell me what and stop. Do not install programs on your own.
2. Ask me which folder to clone into, clone it and read the "Install" section of README.md.
3. The installer changes ~/.claude/settings.json (Claude Code) and ~/.codex/config.toml (Codex), with a backup, and only for the tools I use. Tell me what will change and wait for my confirmation.
4. In the cloned folder, run node orquestra.mjs. It installs the hooks, starts the collector in Docker, starts the runner and opens the office in my browser, already paired.
5. Ask me if I want the runner to start with the computer. If I do, run node orquestra.mjs autostart.
6. At the end, run node orquestra.mjs status, tell me what was installed and how to remove it (node orquestra.mjs uninstall), and remind me that only new sessions show up in the office.

If a command fails, stop and show me the error. Do not read or show the files in ~/.orquestra-office.
```

### Install from the terminal

The commands are the same in PowerShell and bash:

```bash
git clone https://github.com/lucascodev/orquestra-office.git
cd orquestra-office
node orquestra.mjs
```

The last command does everything: it installs the Claude Code and Codex hooks, only for what you use, starts the collector in Docker, starts the runner in the background and opens the office, already paired, at `http://orquestra.localhost:8420`. If Docker is off, it says so and changes nothing.

| Command | What it does |
|---|---|
| `node orquestra.mjs` | installs, starts everything and opens the office; run it again whenever you like |
| `node orquestra.mjs autostart` | makes the runner start with the computer; `autostart off` undoes it |
| `node orquestra.mjs status` | says what is on |
| `node orquestra.mjs runner` | starts only the runner |
| `node orquestra.mjs stop` | stops the collector and the runner |
| `node orquestra.mjs uninstall` | [uninstalls](#uninstall) |

- Claude Code and Codex sessions opened **after** the install show up on their own.
- **After a reboot** the collector comes back with Docker. The runner only comes back by itself with `autostart`, which adds it to your user's login items, with no administrator needed.
- **Why is the runner outside Docker?** It opens Claude Code in your folders and with your login, and a container reaches neither. The office works without it, but with no live terminal, instant messages or New session (Nova sessão).
- The runner's log is in `~/.orquestra-office/runner.log`.
- The container only watches: it runs as an unprivileged user on a read-only file system, with no Linux capabilities and no way to gain privileges. It can write only to its `office-data` volume and to `~/.orquestra-office/attachments`; it reads `~/.claude/projects` and nothing else of yours. Its health check (`/health`) makes `docker ps` show it as unhealthy when it stops answering.

To update, run `git pull`, `node orquestra.mjs stop` and `node orquestra.mjs`. `stop` ends the sessions the office opened; the ones in your terminal go on.

Each part also runs on its own: `node hooks/install-claude-hooks.mjs`, `node hooks/install-codex-notify.mjs`, `docker compose up -d --build`, `node runner/src/main.js` and `node hooks/open-office.mjs`, in that order. The installers come first because they create `~/.orquestra-office/secret`, which `compose.yaml` mounts into the container.

The installers only change what the office wrote and record it in `orquestra-office.json`, next to the configuration file. They can run again without duplicating anything. Before writing, they back up the file and keep the three latest backups. A backup is a full copy, so if the `env` block of your `settings.json` has tokens or passwords, the backup has them too. The [guide](docs/guide.md#how-the-installers-change-your-configuration) has the details: backups, atomic writes, the office address and the secret.

## Pair your browser

Every browser needs a pairing cookie to see or decide anything. The cookie lasts 90 days and is renewed every time the page loads. Without it, the page shows "This browser is not paired" (Este navegador não está pareado).

- **On this computer.** Run `node hooks/open-office.mjs` in the office folder. It asks the collector for a single-use challenge, valid for 30 seconds, then for a pairing code, with a request signed with the secret. Then it opens the paired office in your default browser at `http://orquestra.localhost:8420`. For another browser, copy the address the command prints; it works once, for 2 minutes.
- **The address.** `orquestra.localhost` is always this machine: Chrome, Edge and Firefox already know the name, with no change to the `hosts` file. The browser may look for it at `127.0.0.1` or at `::1`, so Compose publishes the port on both, and no other process can answer on either. The command only uses the name when your office answers on both; otherwise it opens `http://127.0.0.1:8420`, which keeps working. That is also what happens with Safari on a macOS that does not know the name.
- **One pairing per address.** The cookie and the page's preferences only apply to the address they were saved on. If you already used `127.0.0.1`, it stays paired, and the name needs its own pairing.
- **Without IPv6.** If Docker cannot publish on `::1`, write `OFFICE_IPV6_LOOPBACK=127.0.0.2` in the `.env` of the office folder and start it again. The office then opens at `127.0.0.1`.
- **On another device.** In a paired browser, click Devices (Aparelhos), then Pair device (Parear aparelho). Scan the QR code with the other device or open the link on it. It also works once, for 2 minutes.
- **Revoke.** In Devices (Aparelhos), Revoke (Revogar) disconnects a device right away, and Sign out this one (Sair deste) disconnects the current browser.
- **Rotate the secret.** `node hooks/install-claude-hooks.mjs --rotate-secret` is the panic button: it invalidates every paired device, every runner token and every hook that still has the old secret. Then run `docker compose restart office`, because the mounted file does not change inside a running container.

## The office's plugin: memory, skills and mid-turn messages (optional)

The office's plugin gives the agent the project memory tools (`memoria_buscar`, `memoria_salvar` and `memoria_esquecer`), the skills `/orquestra-office:memoria` and `/orquestra-office:passar-o-bastao` and the `memorialista` agent. It also delivers messages mid-turn.

Without anything else, a message you send to a session opened in a terminal or in VS Code waits for the end of the agent's turn: the Stop hook hands it over. The office's Claude Code mod delivers it right away instead, into the running turn, and runs the slash commands you send, so the message box can switch the session's model (`/model`) and effort (`/effort`).

```bash
node hooks/install-claude-mod.mjs           # install for your user (Claude Code 2.1.287 or later)
node hooks/install-claude-mod.mjs --remove  # take it out
```

Run the installer again after updating the repository: it updates the marketplace and the plugin. The plugin lives in `mod/orquestra-office` and this repository is its marketplace. The hooks hand the memory to each session even without the plugin; the plugin is what lets the agent search and save notes. In each interactive session it asks the collector at `127.0.0.1:8420` every 2 seconds for the messages waiting for that session, with the same activity token as the hooks, read from `~/.orquestra-office/activity.header`. When the office is closed it keeps asking quietly and the session goes on as usual. Sessions started before the install keep the old way until they are closed.

## Uninstall

```bash
node orquestra.mjs uninstall
```

The command stops the runner, takes it out of your login items, removes the hooks and takes the collector down. On your settings, it only takes out what the office wrote, and creates nothing if the configuration file does not exist. In `orquestra-office.json`, the Codex record is deleted and the Claude record is left empty, so a later install does not mistake a script or `curl` of yours for an old office hook. `docker compose down -v` also deletes the `office-data` volume.

The secret stays where it is. To delete it, remove the `~/.orquestra-office` folder:

```powershell
Remove-Item -Recurse "$HOME\.orquestra-office"
```

```bash
rm -r ~/.orquestra-office
```

If the container is stopped, activity is lost silently, decisions go back to the terminal and Claude Code carries on as usual.

## Updating from the `http` hooks

Earlier versions used hooks of type `http`. They no longer work: the new collector answers them without effect, and the page shows "There are hooks from an old version on this computer" (Há hooks de uma versão antiga neste computador). The warning goes away 10 minutes after the last request from an old hook. To migrate:

1. Run `node hooks/install-claude-hooks.mjs` once for each Claude Code configuration folder you use (with `CLAUDE_CONFIG_DIR` pointing to it), and `node hooks/install-codex-notify.mjs`. The installer replaces the `http` entries with the new ones, creates the secret and says it migrated. If a `~/.orquestra-office/secret` already exists and you did not create it with the installer, or you are not sure where it came from, run the first installer with `--rotate-secret`: it replaces the key before the collector starts using it.
2. Rebuild the collector with `docker compose up -d --build`. It reads the secret from `~/.orquestra-office/secret`; if the file does not exist, run the installer first.
3. Run `node hooks/open-office.mjs` to pair your browser. Pair your phone with the QR code in Devices (Aparelhos).
4. Restart the runner, if you use it: stop the one that is running and start it again with `node orquestra.mjs runner`.

Sessions that are already open keep the old hooks until they are closed.

## What is stored

**On disk** (the `office-data` volume), only what is needed to draw the office: project folder, session id, subagent name, tool name, file name (without the path), the first word of a command (for example `cargo`, never the arguments) and the token and cost totals. For tests, it also keeps the counts of each run (passed, failed and skipped), the framework and the test files' paths relative to the project, never the test command. For the plan, only its version, state and times. For the day's timeline, only totals per hour: time worked, time waiting for you, how many times you were asked and the cost, with no text, kept for 48 hours. For the summary when you come back, a journal, also of 48 hours: the kind of event (turn finished, error, test run, request to you, session closed, cost), the time, the agent, the project and the numbers, with no text.

**Project memory** (`memory.json`, in the same volume): each note's title, text, tags and dates, whether an agent or a person wrote it, and the project folder. The text goes through the same secret masking as the rest of the collector. Forget a note on the Memory screen. The notes Claude Code itself keeps in `~/.claude/projects/<project>/memory` show on the screen too, with secrets masked; the office only reads them and makes no copy on disk.

**Agents and skills** (`toolbox.json`, in the same volume): the name and the description of each agent and skill a session has at hand, whether it comes from the project, from your user folder or from a plugin, and the folder or plugin it sits in. The instructions inside those files are never read. Closing a room deletes its list.

**Project documentation** (`library.json`, in the same volume): the path, the title and the text of the Markdown files at the root of each project and in its `docs`, `doc` and `documentation` folders, including files git ignores. The text goes through the same secret masking. The limits are 300 documents and 1.5 MB per project, 200 KB per document and 12 million characters overall. Closing a room deletes its documents from the office.

**Paired devices** (`devices.json`, in the same volume): the browser name, the address it was opened from, the dates and the SHA-256 hash of the cookie, never the cookie itself. A device unused for 30 days drops off the list.

**Only in the collector's memory**, for the history and so you can decide with context: the text of your prompts, full commands, the end of each command's output, what the agent writes between its tools, the agent's last reply in each turn, the reports subagents hand back, the messages agents send each other, pending permission requests, queued messages, unused pairing codes, the agent's checklist, the text of its plan, the lines each edit changed in the files and up to 10 failures of the last test run. None of this goes to disk. When the container restarts, the office reads the history and the changes back from the session's transcript, mounted read-only; for that the state keeps the path of each session's transcript, inside `~/.claude/projects`. The history keeps at most 200 entries per session, and images up to 96 MB.

**What the agent writes between its tools** comes from the session's transcript. Compose mounts `~/.claude/projects` read only into the container (`/claude-projects`), and on each hook the collector reads only the lines added to that session's file since the last hook. It takes the text the agent wrote to you and leaves out thinking, tool inputs and results, and your own messages. It only opens files below that folder, with the name the hook gave. To turn it off, point `CLAUDE_PROJECTS_HOST_DIR` in `.env` to an empty folder.

**A folder's recent conversations**, on the New session (Nova sessão) screen, come from the runner, which reads the start and the end of the records in `~/.claude/projects` on the spot and takes the title, the folder, the git branch and the time. With no title, the start of your last message stands in. The runner shows this only to a paired page and keeps none of it.

**Test output is never stored whole.** The collector reads the counts and up to 10 failures (name, place and message, each cut to 300 characters) and drops the rest. Before it keeps the test command (in memory only), the failures, the plan or the checklist, it masks tokens, keys, JWTs, credentials in URLs and `password=` or `token=` values. The same masking applies to command output, to the lines on the Changes (Mudanças) tab and to what the agent writes between its tools.

**In your home folder** (`~/.orquestra-office`, created by the installer and readable only by your user): `secret`, the key shared by hooks, collector and runner, and `activity.header`, the header with the activity token that `curl` reads. The `attachments` folder holds the files you attach to a message (images, PDFs and text files up to 8 MB); the message gives the agent each file's path, the agent opens it from there, and the collector deletes files older than three days. The token lives in a file, not on the command line, because on macOS and Linux any user can see the command line of running processes.

By default the collector only accepts connections from your machine (`127.0.0.1` and `::1`). Every `/api/*` route requires a paired browser, and control actions refuse requests that come from another site open in the browser or that lack the page's own origin.

## Open on your local network

To use the office on your phone, also publish the port on the machine's local network IP. Create a `.env` file in the office folder with that IP:

```dotenv
OFFICE_LAN_IP=192.168.0.10
```

Then start the collector with `compose.lan.yaml`, which adds the port and allows that address in the collector:

```bash
node orquestra.mjs --lan
```

Pair the phone with the QR code (Devices (Aparelhos), then Pair device (Parear aparelho), in a paired browser). The QR link already points to `http://<OFFICE_LAN_IP>:8420`. To go back to local only, run `node orquestra.mjs` without `--lan`.

- A device on the network that was not paired sees nothing: every `/api/*` route answers `401`, also for requests that send `Host: localhost`. Hook routes require the token or the signature.
- A paired device has full control: it sees the sessions, approves permissions and sends messages. Revoke a lost device in Devices (Aparelhos).
- LAN mode is plain HTTP: anyone who can sniff the network can copy the cookie of a paired device. Only turn it on in a network you trust.
- Only paired pages count as viewers; a random page opened on the network does not hold permission requests away from the terminal.
- If the machine's IP changes, update `OFFICE_LAN_IP` in `.env` and start the collector again.
- The runner stays on `127.0.0.1` only. New session (Nova sessão), the live terminal, interrupt and end do not work from the phone.

## Development

The project has no npm dependencies and the page has no build step. There are eight test suites, and CI runs all of them on Node 22 for every pull request and every push to `main`:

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

[CONTRIBUTING.md](CONTRIBUTING.md) explains how to run the office locally with sample data, the layered architecture, the code rules and the commit format.

Browser libraries are copied into `web/vendor`, each with its license next to it:

| Library | Version | What for |
|---|---|---|
| three.js | r187 | the Sede in 3D |
| marked | 18.1.3 | markdown in the agent's replies in the terminal |
| DOMPurify | 3.4.17 | cleaning the HTML generated from markdown before showing it |
| highlight.js | 11.12.0 (ES build from `@highlightjs/cdn-assets`) | syntax colors |
| uqr | 0.1.3 (`dist/index.mjs`) | the QR code to pair another device; the page draws the SVG from the matrix |

To update one, download the package from npm, check the registry `integrity` hash and replace the file in `web/vendor`. DOMPurify and uqr keep the `.js` extension, because the collector's server does not serve `.mjs`.

The signed protocol has two copies, `collector/src/shared/auth/signed-message.js` and `hooks/lib/signed-message.mjs`, because the `hooks/` folder must stay copyable on its own. Both test suites use the same fixed vectors, so a change to only one of them breaks a test.

### Landing page

The landing page lives in `site/`: Portuguese in `site/index.html`, English in `site/en/index.html`. `node site/assemble.mjs _site` builds the published site, with the landing page at the root and the office in demo mode under `demo/`. The `Pages` workflow runs the tests, builds the site and publishes it on every push to `main`.

In a fork, replace the repository and the `https://lucascodev.github.io/orquestra-office/` address in both pages and in `web/index.html`. If an `OWNER` placeholder is left in a page, the build fails and nothing is deployed.

## Security

The office writes to your Claude Code and Codex configuration and decides permission requests on your behalf. Read [SECURITY.md](SECURITY.md) for the threat model and for how to report a vulnerability privately. Do not open a public issue for one.

## License

[MIT](LICENSE).
