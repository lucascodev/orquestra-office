# Changelog

All notable changes to this project are documented in this file, following [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

> **Português.** O changelog fica só em inglês, que é o padrão para quem acompanha as versões. Os termos seguem o [glossário](docs/glossary.md).

## [Unreleased]

### Added

- **Project memory.** The collector keeps short notes per project, shared by every worktree, in `memory.json`. Every new session receives the pinned and most recent notes at the start, through a signed answer to the SessionStart hook. Agents search, save and forget notes with the office plugin's MCP tools, and people read and edit them on the new Memory screen, which draws every project's notes as a brain: projects as hubs, notes around them, `[[links]]` and shared tags tying notes together. The island sheet shows the project's note count.
- **The office plugin grows.** Besides mid-turn messages it brings the memory tools, the `memoria` and `passar-o-bastao` skills and the `memorialista` agent (version 0.2.0). Sessions opened by the runner load it from this repository when it is not installed.
- **Skills and plugins screen.** With the runner on, the page lists installed plugins with on and off, searches the user's marketplaces and installs from them, adds a marketplace and shows the user's own skills, all through Claude Code's own plugin commands.

- **Today's timeline from the collector.** The Today (Hoje) panel shows, hour by hour, how long agents worked, how long someone waited for you, the requests that came in and the cost, with the day's totals. The collector keeps 48 hours of these totals on disk, with no text. Until now only demo mode had them.
- **Checklist, plan and tests in the agent sheet.** The sheet has four tabs: Now (Agora), Tasks (Tarefas), Plan (Plano) and Tests (Testes). Tasks shows the agent's checklist and its count, Plan the latest version of the plan with its state, and Tests the run in progress, the last run with up to 10 failures by name, today's runs and the session's test files. The Tests tab gets a red dot when the last run failed. Claude Code only: Codex does not report any of it.
- **Test runs in any language.** The collector recognizes test commands (jest, vitest, mocha, `node --test`, playwright, pytest, `go test`, `cargo test`, `dotnet test`, maven, gradle, rspec, phpunit, `mix test` and others), reads the summary of 15 frameworks from the output and spots test files by their names. Without a summary it knows, the exit code decides whether the run passed.
- **Plan approval in the permission alert.** The alert shows the plan the agent wants to carry out, with Approve plan (Aprovar plano), by click only, and Keep planning (Continuar planejando), which sends what you wrote to the agent.
- **Signs on the map.** The tag over a character shows ⚗ with a clock while tests run, ✕ or ✓ with the count after a run, ✎ while it writes a test and ☰ with the checklist count. The legend explains them, the island sheet shows the checklist count and the last result per agent, and the timeline in the Today panel (Hoje) lists test runs and approved plans.
- Demo mode shows checklist, plan and tests on the sample agents.

### Changed

- **A readable terminal.** Tools from MCP servers show by the service and what they did, grouped when they come in a row, with their screenshots as thumbnails; Claude Code's own bookkeeping shows quieter. A commit shows by its message and hash, a diff and a status in git's colors, and a command's output keeps its first and last lines with the gap marked. A background command says it is running there, a failed MCP call opens by its error, and notes carry the time.
- **History after a restart.** The sheet reads what the collector missed back from the session's transcript when it opens.
- **The agents card shows only who is still in the office**, as the map does, and Claude Code's own helper subagents no longer get a desk.
- **Approvals with the terminal's choices.** A permission can be allowed once, allowed without asking again for the rule Claude Code suggested (shown in the alert), or denied with what to do instead, now in the alert too. A plan is approved accepting edits or reviewing each one, the two ways the terminal offers. The hook builds the rules and the mode from the request itself; the office only picks the choice.
- **The alert and the agent sheet together.** With the sheet open, the alert sits in the map beside it instead of under it, and only points to the sheet when the sheet shows the same request. The sheet's buttons wrap instead of running off its side.
- **Plans up to 60,000 characters** arrive whole and can be approved from the office (it was 20,000).
- **Codex with another `notify`.** The Codex installer no longer gives up when `config.toml` already has a `notify`, such as the Codex app's for computer use: it chains it, so `hooks/office-codex-notify.mjs` reports the turn to the office and then hands it to your command, and `--remove` gives your command back.

### Fixed

- **A request decided in the terminal stayed in the office.** Claude Code keeps the hook that holds a request running after you answer in the terminal, so the office kept asking until the request expired. It now leaves the office when the same tool runs, the turn ends, the session closes or the agent asks for another plan.
- **Plan mode in sessions the office opens.** Headless Claude Code drops ExitPlanMode and AskUserQuestion without a prompt tool, so those sessions could never ask for a plan's approval. The runner now passes `--permission-prompt-tool stdio` and denies, with the reason, whatever the office hooks leave undecided.

### Security

- **Test output, checklist and plan.** The collector never stores the whole test output: only the counts and up to 10 failures, each field cut to 300 characters, and the test command cut to 200. It masks tokens, keys, JWTs, credentials in URLs and `password=` or `token=` values in the command, the failures, the plan and the checklist. The test command, the checklist, the failures and the plan text stay in memory and never reach the disk, and the state file can be read only by its owner. The page shows the plan without raw HTML, images, styles or form elements, and only with `http`, `https` and `mailto` links.

## [0.1.0] - 2026-11-19

First public version.

### Added

- **Live office.** A Node collector with no dependencies, running in Docker on `127.0.0.1:8420`, that receives Claude Code events through hooks and Codex events through `notify`. Each session gets a character, and each subagent sits next to whoever started it.
- **Sede (HQ).** The office became a single-storey open-plan building in 3D pixel art, with a 6-desk island per project in the colors of its theme, and common areas shared by everyone: meeting room, pantry, game room, lounge, reception and yard. The Sede is the office's only page.
- **Camera and navigation in the Sede.** Interactive isometric camera, minimap, follow an agent with the camera, and search with `Ctrl K` (`Cmd K` on a Mac) for agents, rooms and actions.
- **Sede interface.** Alert for whoever needs you, agent drawer with status, live terminal or history and message box, island sheet with who sits there, the day's numbers, the theme and "New session in this folder" (Nova sessão nesta pasta), queued message counts and labels that stay readable when zoomed out.
- **Sede on phones.** Below 720 px, the map fills the screen and the panels move to a bottom sheet with tabs.
- **Life in the office.** Characters that type, read, raise a hand and leave through the door depending on what the agent is doing, with a free-time routine, a temperament of their own, thought bubbles, gestures and delegation and hand-off conversations. They walk along a corridor graph without going through furniture.
- **Decisions from the browser.** Approve or deny permission requests, answer the agent's questions and send messages that arrive at the end of the turn.
- **Runner** on `127.0.0.1:8421`, outside Docker, that opens Claude Code sessions from the office, with a live terminal, Interrupt (Interromper) and End session (Encerrar sessão).
- **Usage, tokens and cost.** An office status line that passes the 5-hour and weekly usage windows, tokens and the day's cost on to the collector.
- **LAN mode** with `compose.lan.yaml`, to open the office on a phone on the same network.
- **Device pairing.** Every browser must be paired to see or decide anything. `node hooks/open-office.mjs` opens the office, already paired, in the default browser, and the Devices (Aparelhos) button in the Sede lists devices, pairs another one with a single-use QR code or link, and revokes a device or the current browser (Sign out this one, "Sair deste"). Without pairing, the Sede shows "This browser is not paired" (Este navegador não está pareado) with the command to run.
- **Old hooks warning** in the Sede while an `http` hook from an earlier version keeps sending events, and a warning when the secret is missing.
- **Demo mode** with `?modo=demo`, with sample agents and no API requests.
- **Landing page** in Portuguese and English, with the live demo inside the page and a static preview of the Sede on narrow screens, published to GitHub Pages by the `Pages` workflow.
- **CI** with the five test suites (landing page, page, collector, runner and hooks) on every pull request and push to `main`, actions pinned by hash, and Dependabot for them.
- MIT license.
- ADR 0001, layered architecture, and ADR 0002, authentication between hooks, collector and panel.
- Community files: contributing guide, code of conduct, security policy, issue and pull request templates, `CODEOWNERS` and `.editorconfig`.
- Glossary of product terms in English and Portuguese (`docs/glossary.md`).
- Usage guide in English and Portuguese (`docs/guide.md` and `docs/guia.md`), with the details that left the README: life in the office, the agent sheet's terminal, approving and answering, messages, the runner, usage and cost, and how the installers change your configuration.

### Changed

- **Layered architecture** in the collector, the runner, the page and the hooks: domain without I/O, use cases, separate Claude Code and Codex adapters, composition at the edge, and a layer test per package that reads the imports.
- The collector and the runner publish structured fields (`actionId`, `subject`) instead of ready-made sentences, and the page builds the sentences from them.
- The hook installers separate building `settings.json` and `config.toml` from reading and writing the files, and record what they wrote in `orquestra-office.json`.
- The landing page opens the install section on the Docker tab. `npx` shows as "coming soon" until the package is published.
- **`command` hooks instead of `http` hooks.** Activity goes through the system `curl`, in the background and without a shell, and permission requests, questions and the end of a turn go through `hooks/office-decision.mjs`. Reinstalling is required: the installer replaces the old `http` entries and says it migrated. See "Updating from the `http` hooks" in the [README](README.md#updating-from-the-http-hooks).
- **Install.** The installers run before `docker compose up`, because they create the secret in `~/.orquestra-office/secret` that `compose.yaml` mounts into the container, and `node hooks/open-office.mjs` completes the install.
- The office address is written into each hook's command, and `localhost` becomes `127.0.0.1`.
- **Documentation in English first.** The README, the contributing guide, the code of conduct and the security policy are in English, with the Portuguese version next to each one (`README.pt-BR.md`, `CONTRIBUTING.pt-BR.md`, `CODE_OF_CONDUCT.pt-BR.md`, `SECURITY.pt-BR.md`). The README gained badges, screenshots and an animation of the Sede in demo mode, and a diagram of how the parts connect.

### Removed

- The cloud team tab, which required the container to mount the project root, `.env` included.
- The per-project room page: the Sede became the only page, and `?vista=sede` is still accepted but no longer needed.
- Hooks of type `http`. The collector answers them without effect and shows the old hooks warning.

### Security

- **Hooks.** The installers write atomically, keep a `settings.json` that is a symlink, only touch what the office wrote, refuse a `settings.json` that is not an object and a folder with characters the shell interprets, and keep only the three latest backups, without overwriting the previous one.
- **Office address.** `OFFICE_URL` only accepts an address on this machine. A remote address requires `--allow-remote-office` and `https://`, and a refused value turns the hook off instead of falling back to the default. No hook reads `OFFICE_URL` during the session, because a project's `.claude/settings.json` can set it.
- **SessionStart** does not run a `git.exe` planted in the open repository.
- **Collector.** It refuses reads and actions from another site or another local port, prevents other pages from framing the office, uses `Referrer-Policy: same-origin`, answers `413` and stops reading a body over the limit, limits viewers and drops those who do not read the stream, trims long `cwd` values and ids, and does not crash on prototype keys or malformed URLs.
- **Runner.** It does not crash on malformed URLs.
- **Phase S of ADR 0002.** Whoever answers on port 8420 while the collector is stopped, another user on the machine or a remote `OFFICE_URL` can no longer decide permissions: `office-decision.mjs` signs the request with HMAC-SHA256, only accepts a signed reply bound to the nonce, and never returns `updatedPermissions`, `additionalContext` or `interrupt`. Every `/api/*` route requires a paired device, on `127.0.0.1` too, and an unpaired device on the network gets `401`. The agent can no longer approve its own requests with an allowed `curl`. The runner requires a token obtained with a challenge signed by the collector. `--rotate-secret` revokes devices, tokens and hooks at once.
- **Landing page.** Its own content security policy on the pages and on the demo inside the iframe, and the build refuses to publish a page with the `OWNER` placeholder or to delete a folder it did not build.

[Unreleased]: https://github.com/lucascodev/orquestra-office/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/lucascodev/orquestra-office/releases/tag/v0.1.0
