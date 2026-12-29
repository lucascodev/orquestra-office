# Changelog

All notable changes to this project are documented in this file, following [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

> **Português.** O changelog fica só em inglês, que é o padrão para quem acompanha as versões. Os termos seguem o [glossário](docs/glossary.md).

## [Unreleased]

### Added

- **The page in English.** The office follows the browser's language, in English or Portuguese, and a button next to the shortcut keys switches it. The demo, the dates and the numbers follow too. What the agents write and the office plugin's skills stay as they were written. The runner now answers a refused session with an id, and the page has the words for it.
- **Go on with a closed conversation.** The New session (Nova sessão) screen lists the recent Claude Code conversations of the folder, with title, time and git branch, and resumes the one you choose under the same session. A conversation still open in a terminal or in the office shows as open and cannot be resumed. The runner reads the list from Claude Code's own records (`GET /sessions/recent?cwd=`) and only accepts an id that is on it. Restart the runner to use it.
- **While you were away.** Coming back to the office after 10 minutes or more, a card sums up who is waiting for you, who stopped with an error or failing tests and who finished, with the requests, the test runs and the cost of the period. Each line opens the agent's sheet, and the card does not show when nothing happened. The collector keeps a 48-hour journal for it, on disk, with kinds, times and numbers and no text; `GET /api/journal?since=` reads it from a paired page.
- **What changed.** A fifth tab in the agent sheet, Changes (Mudanças), lists the files the agent changed in the session with the lines added and removed, and opens each one on its diff with line numbers. The island sheet adds up the project's sessions. When two open sessions change the same file within 30 minutes, both get a ⇄ sign on the map, the file says who else is in it and the office can call you; two worktrees do not count. The diff comes from Claude Code's editing tools, is kept in memory only with secrets masked, and is read back from the session's transcript after a restart. A file changed by a terminal command does not show, and Codex does not report changes.
- **Notices when you are elsewhere.** With the office tab hidden or out of focus, the page calls you when an agent needs you, a turn of more than a minute ends, a session stops with an error or a test run fails: a count in the title, a system notification and, if you want, a short sound. The new Notices (Avisos) screen turns each one on or off. A notification never shows the command, and a click on it opens the agent's sheet.
- **One command to run the office.** `node orquestra.mjs` installs the hooks of the tools you use, starts the collector, starts the runner in the background and opens the office, already paired. `stop`, `status`, `runner` and `uninstall` do what they say, `autostart` makes the runner start when you log in, and `--lan` also serves your local network. The runner no longer needs a terminal kept open.
- **The office has a name.** `node hooks/open-office.mjs` opens `http://orquestra.localhost:8420`, with no change to the `hosts` file. Compose now publishes the port on `::1` as well as `127.0.0.1`, so no other process can answer for the name, and the command falls back to `127.0.0.1` when the office does not answer on both. `127.0.0.1` keeps working; the new address needs its own pairing. Rebuild the collector and restart the runner to use it.
- **Install by asking your agent.** The README and the project page have a prompt to paste into Claude Code or Codex. It checks the requirements, asks before changing your configuration and stops on an error.
- **Agents and skills screen.** A button at the top, also in the search, lists what a session of each project has at hand: the agents and skills of the project (`.claude/agents`, `.claude/skills`, `.agents/skills`, `.codex/agents`), the ones in your user folder and the ones each installed plugin brings, with filters, a search and, for each one, what it does, when to use it and how to call it, ready to copy. The list is rebuilt when a Claude Code session starts, by a process the hook leaves running so the session does not wait for it; only the name and description at the head of each file are read. It is kept in `toolbox.json`, apart from the office state.
- **A way to the site.** The Orquestra Office name in the corner, and an action in the search, open the project's site in another tab.
- **An east wing.** The Sede is 7 wider, with three rooms closed in glass: the server room (Sala de servidores) with racks whose lights blink, a cooling unit and a console; your room (Sua sala) with your desk; and the reading room (Sala de leitura) with bookshelves, a reading table and armchairs.
- **Agents come to you.** An agent that has needed you for 30 seconds leaves the desk and stands in line in front of your desk, request in hand, the longest wait first. An agent stopped by an error for 10 seconds goes to look at the racks in the server room. With reduced motion both stay at the desk.
- **The projects' documentation in the library.** A button at the top, also in the search, opens the Markdown documents of each project: the ones at its root and in `docs`, `doc` and `documentation`. Each project has a bookcase in the reading room, with one book per document, and a click on it opens the screen at that project. The search looks inside the texts and opens the document at the line it found; links between documents work, and each page has an outline. The documents are read again when a Claude Code session starts, without the session waiting, and kept in `library.json` with secrets masked.
- **A staff for the building.** Besides reception there is IT, who goes between the console and the racks; a caretaker who sweeps, wipes the glass and waters the plants; a librarian who takes books off the shelves and puts each one back in its slot; a gardener who rakes the fallen leaves into a pile and bags them; a guard for the night; and you, at your desk. Each one keeps hours, with rounds, rests and lunch.
- **Day and night.** The light of the Sede follows the clock of your computer, from sunrise to night, with each room's own lights and the lamp posts on after dark. The clocks on the walls tell the time.
- **Computers that show the work.** Each agent at work has a Linux desktop on its monitor: a terminal with its commands and output, a browser with what it searched or opened, an editor with the change, the file it reads, its checklist, or the request waiting for you. The camera now goes close enough to read it, and the card over a character shows it too. The page reads the history only of the agents you look at up close.
- **A more natural walk.** The step follows the distance covered, people turn instead of snapping to a new direction, and one pose blends into the next.
- **Peek and follow.** Resting the mouse on a character shows a card with what it is doing, its tests, its checklist and its queue. A double click on it opens the sheet and makes the camera follow.
- **Shortcut keys.** P goes to the request waiting for you, without deciding it; F follows the agent under the mouse or in the open sheet; T opens the sheet to write to it; ? lists every key and has a switch to turn these four off.
- **A reaction to the tests.** When a run ends, whoever is at the desk celebrates with confetti if it passed, or puts both hands to the head if something failed.
- **Ping-pong in pairs.** Nobody plays alone: two people go to the table together, play for a minute and a half and leave together.
- **A server for each project.** In the server room each project the office remembers has a rack in the color of its theme, with bars that rise as its memory grows. Up close it shows the project's name and how many notes it holds, and a click opens the Memory screen filtered to it.
- **Robots that clean.** Four robot vacuums go round the corridor, the pantry, the work area and the reception, and a mower goes round the lawn. Dust, crumbs, coffee, paper, leaves and tall grass build up little by little, somewhere else each time; the robots leave their base every so often, clean it all and go back to charge. They steer around furniture and people.
- **A living yard.** The fountain has jets, ripples and fish; the trees are of five kinds, sway in the wind and drop leaves; the flag waves, butterflies go over the flower beds and the coffee steams. With reduced motion all of it holds still.
- **More to do in free time.** A snack from the vending machine in the pantry, a book at the reading table, an armchair or the shelves, and some air on a bench in the yard.
- **A fuller building.** A kanban board, dashboards, a clock and posters on the walls, a dartboard in the game room, and in the yard flower beds, lamp posts, a fountain, a bike rack and a third car.

- **Project memory.** The collector keeps short notes per project, shared by every worktree, in `memory.json`. Every new session receives the pinned and most recent notes at the start, through a signed answer to the SessionStart hook. Agents search, save and forget notes with the office plugin's MCP tools, and people read and edit them on the new Memory screen, which draws every project's notes as a brain: projects as hubs, notes around them, `[[links]]` and shared tags tying notes together. The island sheet shows the project's note count. The screen also shows, read only, what Claude Code remembers of each project on its own, and the agent's search covers it; filters by project and kind, and a search that ignores accents, find a note.
- **The office plugin grows.** Besides mid-turn messages it brings the memory tools, the `memoria` and `passar-o-bastao` skills and the `memorialista` agent (version 0.2.1). Sessions opened by the runner load it from this repository when it is not installed.
- **Plugins screen.** With the runner on, the page lists installed plugins with a switch and what each one brings, searches the user's marketplaces and installs from them, and adds a marketplace, all through Claude Code's own plugin commands.

- **Today's timeline from the collector.** The Today (Hoje) panel shows, hour by hour, how long agents worked, how long someone waited for you, the requests that came in and the cost, with the day's totals. The collector keeps 48 hours of these totals on disk, with no text. Until now only demo mode had them.
- **Checklist, plan and tests in the agent sheet.** The sheet has four tabs: Now (Agora), Tasks (Tarefas), Plan (Plano) and Tests (Testes). Tasks shows the agent's checklist and its count, Plan the latest version of the plan with its state, and Tests the run in progress, the last run with up to 10 failures by name, today's runs and the session's test files. The Tests tab gets a red dot when the last run failed. Claude Code only: Codex does not report any of it.
- **Test runs in any language.** The collector recognizes test commands (jest, vitest, mocha, `node --test`, playwright, pytest, `go test`, `cargo test`, `dotnet test`, maven, gradle, rspec, phpunit, `mix test` and others), reads the summary of 15 frameworks from the output and spots test files by their names. Without a summary it knows, the exit code decides whether the run passed.
- **Plan approval in the permission alert.** The alert shows the plan the agent wants to carry out, with Approve plan (Aprovar plano), by click only, and Keep planning (Continuar planejando), which sends what you wrote to the agent.
- **Signs on the map.** The tag over a character shows ⚗ with a clock while tests run, ✕ or ✓ with the count after a run, ✎ while it writes a test and ☰ with the checklist count. The legend explains them, the island sheet shows the checklist count and the last result per agent, and the timeline in the Today panel (Hoje) lists test runs and approved plans.
- Demo mode shows checklist, plan and tests on the sample agents.

### Changed

- **The map is no longer pixelated.** It is drawn at the screen's full resolution with smooth edges, soft shadows that fall on the floor beside each piece, warmer light from above and cooler light from below, and floors with clean joints. Characters move 30 times a second instead of 12. The page now draws all the time, since the staff is always in the building; it still stops while the tab is hidden, and with reduced motion it draws only when something changes.

- **No island for a project with nobody in it.** An island used to stay on the map until you closed the room or 30 days went by, so the building filled up with empty desks. Now it is there only while the project has an agent in the Sede, and the room list and the search follow the map. The office still remembers the room, so the project comes back with the theme you chose.

- **A readable terminal.** Tools from MCP servers show by the service and what they did, grouped when they come in a row, with their screenshots as thumbnails; Claude Code's own bookkeeping shows quieter. A commit shows by its message and hash, a diff and a status in git's colors, and a command's output keeps its first and last lines with the gap marked. A background command says it is running there, a failed MCP call opens by its error, and notes carry the time.
- **Commands that read like in an editor.** In the history, the program, its options and its texts have their own colors, and a long machine path shows only its end; copying still gives the command as typed. A file or script written inside a command shows apart, by its name and in its language, and so does the code a command read. Code keeps its lines whole and scrolls sideways, a command that failed shows more of its output, and code that mentions an error is no longer painted red.
- **History after a restart.** The sheet reads what the collector missed back from the session's transcript when it opens.
- **The agents card shows only who is still in the office**, as the map does, and Claude Code's own helper subagents no longer get a desk.
- **Approvals with the terminal's choices.** A permission can be allowed once, allowed without asking again for the rule Claude Code suggested (shown in the alert), or denied with what to do instead, now in the alert too. A plan is approved accepting edits or reviewing each one, the two ways the terminal offers. The hook builds the rules and the mode from the request itself; the office only picks the choice.
- **The alert and the agent sheet together.** With the sheet open, the alert sits in the map beside it instead of under it, and only points to the sheet when the sheet shows the same request. The sheet's buttons wrap instead of running off its side.
- **Plans up to 60,000 characters** arrive whole and can be approved from the office (it was 20,000).
- **Codex with another `notify`.** The Codex installer no longer gives up when `config.toml` already has a `notify`, such as the Codex app's for computer use: it chains it, so `hooks/office-codex-notify.mjs` reports the turn to the office and then hands it to your command, and `--remove` gives your command back.

### Fixed

- **Names piled up at the corner of the map.** When the map opened, a new agent arrived or the room names changed, the names showed at the top left of the screen before jumping to their place.
- **The tabs of the agent sheet disappeared under a long plan.** With a plan taller than the sheet, the row of tabs was squeezed until none could be clicked.
- **The Today tab ran off the side on a phone.** The hidden table that describes the chart to screen readers widened the page.
- **The office page has its icon.** The browser asked for one that did not exist.
- **The message box ran off the agent sheet.** In a session opened from the office, the model and mode pickers pushed the send button out of the drawer.
- **Agents that finished and stayed at their desks.** Claude Code sends no end for the subagent that reads web pages, nor for a subagent you interrupt, so both kept working on the map for hours. A subagent now leaves when the call that waited for it comes back, or after 30 minutes of silence unless it waits for you. A subagent its coordinator wakes up after it delivered, and a session resumed after it closed, are back in the office instead of being removed while they work. A session killed in the middle of a turn stops counting as working after 30 minutes of silence.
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
