**English** | [Português (Brasil)](guia.md)

# Guide

How the office behaves once it is installed. Installing, pairing and uninstalling are in the [README](../README.md). The interface is in Portuguese only, so buttons are named in English with the on-screen label in parentheses.

## The Sede (HQ)

- The Orquestra Office name in the corner opens the project's site in another tab.
- Every project shares the same Sede, a single-storey open-plan building seen from above. Each project gets an island of 6 desks in the work area; a project with more people gets more than one island. Sessions and their subagents sit together, and free desks stay visible.
- The island shows up when the project's first session starts and goes away when its last agent leaves the Sede, which takes up to 30 minutes after the session ends. The theme you chose is kept: the project comes back with it on the next session, unless you closed the room or it stays quiet for 30 days.
- Each island has one of 7 themes, which paints its carpet, desks and chairs: Lab (Laboratório), Café, Library (Biblioteca), Garage (Garagem), Space station (Estação espacial), Garden (Jardim) and Arcade (Fliperama). Pick the theme in the island sheet, which opens from the project name in the rooms list or with a click on the island.
- Around the islands are the common areas, shared by every project: meeting room, pantry, game room, lounge and reception, the east wing with the server room, your room and the reading room, plus the yard in front of the building, with a garden, a fountain and benches.
- The building has a staff of its own, who are nobody's agents: reception at the counter, IT between the console and the racks, the caretaker sweeping, wiping the glass and watering the plants, the librarian putting books away, the gardener in the yard, the guard who looks after the building at night, and you, seated at the desk of your room.
- Everyone on the staff keeps hours, by your computer's clock: they arrive, do their round every so often, rest in between, have lunch and go home. The guard works from 6 pm to 7 am.
- The light follows your computer's clock: the sun comes up, crosses the sky and sets, and then each room turns its own lights on and the lamp posts light the yard. The clocks on the walls tell the right time.
- The trees in the yard drop leaves, and the gardener goes from one to the next: rakes the leaves into a pile, bags them and carries the bag away.
- The bookcases of the reading room hold the projects' documentation (see [Project documentation](#project-documentation)). Each book is a document: the librarian takes books off a shelf, leaves them on the table and returns the previous pile, each book to its own slot.
- Four robot vacuums look after the corridor, the pantry, the work area and the reception, and a mower looks after the lawn. Dirt (dust, crumbs, coffee, paper, leaves, tall grass) builds up little by little, somewhere else each time. Every so often the robot leaves its base, cleans it all, goes back and charges until the next round. It steers around furniture and around whoever is in the way; with no room to pass, it waits with a red light.
- Computers that are on show a Linux desktop with what the agent is doing: the terminal with its commands and their output, a browser with the search or the page it opened, an editor with the change, the file it is reading, its checklist, or the request waiting for you. Zoom in to read it, or rest the mouse on the character. The commands, searches, addresses and changes are the ones in the history; the search results and the content of the pages are only drawn.
- In the server room, each project has a server of its own, in the color of its theme, even when nobody is working on it. The blue bars rise as the project's memory grows. Up close you see the name and how many notes it holds, and a click opens the Memory screen (Memória) filtered to the project. There are nine racks: with more projects than that, the ones with someone in them stay, then the most recent. A free rack only shows an orange light.
- Every character wears a tag with its name, its title and the color of its status. Characters with queued messages show how many on the tag and in the island sheet. While an agent tests or works through its checklist, the tag also shows a sign (see [Signs over the character](#signs-over-the-character)).
- A session opened in a git worktree joins the island of the main repository.
- Roles defined in the project's `.claude/agents` get a named desk even when nobody is in that role. For this, only the file names are read. The full list, with descriptions, is on the [Agents and skills](#agents-and-skills) screen.
- The interface follows the Orquestra Design System: the same color, type, spacing and radius tokens (`web/styles/tokens.css`), statuses always with a glyph and text, and the app's terminal panel.

## The agent sheet

Click a character, or its name in the island sheet or in search (`Ctrl K`, `Cmd K` on a Mac), to open its agent sheet in the drawer on the right. It holds the answer options, the message box and the history.

In the history, a long path of your machine shows only its end, starting with `…/`, and a file the agent wrote inside a command shows apart, by its name. The **copiar** (copy) button gives the command as the agent typed it.

To peek without opening the sheet, rest the mouse on a character: a card shows its computer screen, what it is doing now, its tests, its checklist and its queued messages. A double click on the character opens the sheet and makes the camera follow the agent.

Keys that work anywhere on the page, except while you type or with a dialog open:

- **P** moves the focus to the request waiting for you. It decides nothing: allowing and denying stay on the A and N keys, with the focus on the request.
- **F** makes the camera follow the agent under the mouse, or the one whose sheet is open. Again, it stops following.
- **T** opens the agent's sheet with the cursor in the message box.
- **?** shows every key. The same list opens with the **?** button next to the zoom, and it is where you turn these four keys off.

To widen the drawer, hover over its left edge and drag. The browser remembers the width; a double click on the edge resets it, and with focus on the edge the arrow keys change the width too.

The sheet has five tabs: Now (Agora), Tasks (Tarefas), Plan (Plano), Tests (Testes) and Changes (Mudanças). Now holds the status, the terminal and the message box, described below. The others are in [Checklist, plan and tests](#checklist-plan-and-tests) and [What changed](#what-changed).

The terminal in the agent sheet:

- Each line has the time and an icon colored by tool type: read, edit, command, web, delegation, task list.
- The agent's replies are rendered as markdown, with lists, bold, links and code blocks with syntax colors.
- An edit shows as a diff, with removed lines in red and added lines in green. A written file shows with its language's colors, and a command shows with `$` in front. Details longer than 12 lines start collapsed.
- In a git command, a commit shows by its message and the hash it made, with the files it took one click away; a `git diff` shows in diff colors and a `git status` with its marks colored.
- A command's output keeps its first 12 and last 12 lines; in between, the terminal says how many were left out. A command left in the background shows as running in the background (rodando em segundo plano).
- Tools from other services (MCP), such as the browser, show by the service's name and what they did ("Chrome · abriu a página: …"), grouped when they come in a row; the screenshots and images they return show as thumbnails. Claude Code's own bookkeeping, such as loading tools, shows quieter.
- If the collector restarts, the sheet reads what happened before back from the session's transcript when it opens.
- Commands and code blocks have a copy button.
- If you scroll up to read, the terminal does not pull you back down: "↓ new lines" (↓ novas linhas) shows up when something new arrives.
- The expand button, in the corner of the terminal, opens the terminal over the whole page; Esc or the same button closes it.

## Approve, deny and answer

When Claude Code is about to ask for a permission or ask a question, the hook holds the request in the collector and it shows up in the office. You decide there and the answer goes back to the session.

- A request is only held if a paired office page is open. Without one, it goes straight to the terminal, as usual.
- Only a paired page decides. If the collector's reply is not signed with this machine's secret (an old collector, or the collector stopped and another program on port 8420), the request goes to the terminal. An approval from the office never rewrites the command. The office only picks among closed choices; the hook, on your machine, builds the answer Claude Code reads.
- The collector holds a request for up to 120 seconds (the container's `OFFICE_HOLD_SECONDS` variable). With no answer by then, or if you click Decide in the terminal (Decidir no terminal), the request goes back to the terminal.
- While a request is held, the terminal shows "Esperando você no escritório" (waiting for you in the office).
- The choices are the terminal's:
  - Allow (Permitir, the A key) allows this once.
  - Allow and don't ask again (Permitir e não perguntar de novo) shows up when Claude Code itself suggested a rule for the request, and shows that rule, such as `Bash(npm test:*)`. The hook saves exactly the suggestions Claude Code sent with the request, where the terminal would save them; nothing from the office becomes a rule.
  - Deny (Negar, the N key), with the "what to do instead" field (O que fazer em vez disso). The agent reads what you write.
- If you decide in the terminal while the request is in the office, it leaves the office as soon as the session moves on: when the same tool runs, when the turn ends, when the session closes or when the agent asks for another plan.
- With the agent's sheet open, the alert at the top only says the request is in the sheet, so the same request is not shown twice.
- A session the office opened (through the runner) has no terminal. Its requests have no Decide in the terminal, and a request nobody decides is denied, with the reason for the agent.

## Notices outside the tab

When the office tab is hidden or out of focus, the office calls you. The Notices (Avisos) button at the top chooses when and how; the search (Ctrl K) opens the screen too.

- **When:** an agent needs you, a turn of more than a minute ends, a session stops with an error, a test run fails or two sessions change the same file. Each one can be turned off. A subagent only calls you when it needs you or when its tests fail.
- **How:** the page title always counts who is waiting for you. The system notification starts once you tick the option and the browser allows it. The short sound is off at first.
- A click on the notification brings the tab forward and opens the agent's sheet. The decision stays inside the office: the notification has no allow button.
- The notification shows only the agent, the project and the reason, never the command, because it may show on a locked screen.
- With several office tabs open, only one calls you, and none does while you are looking at another of them.
- A tab must be open. On a phone over the local network the address is `http` and the browser allows no notifications; the count in the title and the sound remain.

## While you were away

When you come back after 10 minutes or more, a card on the right sums up what happened: who is waiting for you now, who stopped with an error or failing tests and who finished, in that order, with the requests, the test runs and the cost of the period. A click on a line opens the agent's sheet; the **×** closes the summary (Enquanto você estava fora).

- **What counts as away:** the office tab hidden, out of focus or closed, or the computer asleep. Each browser remembers its own last visit.
- Each agent shows once, by where it ended up: an error it already got over does not count against it.
- If nothing happened, the card does not show. The collector keeps 48 hours, so a longer absence shows only that much.

## Checklist, plan and tests

Claude Code reports the agent's task list, its plan and its test runs. The office shows them in the agent sheet and over the character. Codex only reports the end of each turn, so none of this shows for Codex agents. In demo mode (`?modo=demo`), the sample agents show all of it.

### Signs over the character

The tag over the character shows one sign at a time, the first one that applies:

| Sign | When |
|---|---|
| ⚗ testing 0:12 (testando 0:12) | tests are running; the clock counts the time |
| ⇄ same file (mesmo arquivo) | another session changed the same file less than 30 minutes ago (see [What changed](#what-changed)) |
| ✕ 2 failed (2 falharam) | the last run failed, until the next run |
| ✓ 250 passed (250 passaram) | the last run passed, for 1 minute after it ends |
| ✎ writing test (escrevendo teste) | the last file the agent created or edited is a test file, for up to 1 minute |
| ☰ 4/7 | the checklist has open items: 4 of 7 done |

With none of them, the tag shows only the name, the title and the status. The legend (Legenda) explains the signs. The island sheet shows, for each agent, the checklist count and the result of the last run. The timeline in the Today panel (Hoje) lists each test run and each approved plan, for example "ran the tests: 2 failed, 248 passed" (rodou os testes: 2 falharam, 248 passaram).

When a run ends, whoever is at the desk reacts for 5 seconds: celebrates with confetti if the tests passed, or puts both hands to the head if something failed. With "reduce motion" turned on, only the sign on the tag changes.

<p><img src="images/work-tags.png" width="640" alt="Characters on the map with the five signs over them: one running tests, one whose tests just passed, one whose tests failed, one writing a test and one with a checklist at 4/7, next to the legend"><br><sub>Signs over the characters: ⚗ testing, ✓ passed, ✕ failed, ✎ writing a test and ☰ checklist.</sub></p>

### Tasks

The Tasks (Tarefas) tab shows the agent's own checklist, the one it builds with Claude Code's task tools. Each item has its status: to do (a fazer), in progress (em andamento) or done (feito). The count, such as "4 of 7 done" (4 de 7 feitas), also shows on the tab. The list only changes when the agent updates it.

<p><img src="images/checklist-tab.png" width="640" alt="Agent sheet on the Tasks tab, with a checklist of 7 items and 4 done"><br><sub>Tasks (Tarefas) tab: the agent's checklist, with 4 of 7 done.</sub></p>

### Plan

When the agent finishes a plan in plan mode and asks to go ahead, the permission alert at the top shows the plan itself, under the agent's name and "finished the plan and wants your approval" (terminou o plano e quer sua aprovação).

- Approve and accept edits (Aprovar e aceitar edições) approves and lets the session accept file edits without asking, and Approve and review each edit (Aprovar e revisar cada edição) approves and keeps asking at every edit. They are the two ways the terminal offers. Both only work with a click: they have no keyboard shortcut, so nobody approves a plan without reading it.
- Keep planning (Continuar planejando), or the N key, denies the request and sends what you wrote in the field to the agent, which goes back to planning with it.
- Decide in the terminal (Decidir no terminal) sends the request back to the terminal, like any other permission request.
- A plan longer than 60,000 characters arrives cut; the rest is in the terminal, and only there can it be approved.
- A session the office opened can also work in plan mode and ask for the plan's approval.

The Plan (Plano) tab shows the latest version, its state (waiting for your approval, approved, or replaced by a new version) and the time. It fetches the text from the collector when you open it. The text only lives in the collector's memory: after a restart, the tab says the collector no longer has it.

<p><img src="images/plan-approval.png" width="640" alt="Permission alert at the top of the Sede with a plan to approve, the field for what to change, Keep planning, Approve and review each edit and Approve and accept edits"><br><sub>Plan in the permission alert: Approve and accept edits (Aprovar e aceitar edições) or Approve and review each edit (Aprovar e revisar cada edição), by click only, or Keep planning (Continuar planejando) with a comment.</sub></p>

### Tests

The office recognizes a test run in any language, in three ways:

- **By the command.** jest, vitest, mocha, `node --test`, playwright, cypress, pytest, tox, `go test`, `cargo test`, `dotnet test`, maven, gradle, rspec, `rails test`, phpunit, pest, `mix test`, `flutter test`, `swift test`, and the `test` scripts of npm, pnpm, yarn and bun, among others. A `cd` or environment variables at the start of the command do not get in the way.
- **By the output.** The summary of 15 frameworks gives the passed, failed and skipped counts: jest, vitest, pytest, node:test and TAP, go, cargo, dotnet, maven, gradle, mocha, rspec, phpunit, mix and playwright. Jest, vitest, pytest, node:test, TAP, go, cargo and rspec also give each failure's name, file and line, and message. Without a summary it knows, the office only says whether the command ended well or with an error.
- **By the test files.** Names such as `*.test.*`, `*.spec.*`, `__tests__/`, `test_*.py`, `*_test.go`, `*Test.java`, `*Tests.cs`, `*_spec.rb` and `*Test.php`, and the `test/`, `tests/` and `spec/` folders.

The Tests (Testes) tab shows:

- the run in progress, with its clock;
- the last run, with the passed, failed and skipped counts and up to 10 failures with name, file and line, and message;
- today's runs, the latest first;
- the session's test files, whether the agent read, created or edited each one, and how many failures of the last run were in it.

When the last run failed and the tab is not open, the tab gets a red dot.

<p><img src="images/tests-tab.png" width="640" alt="Agent sheet on the Tests tab, with tests running, the last run with 2 named failures and the session's test files"><br><sub>Tests (Testes) tab: the run in progress, the last run with each failure and the test files.</sub></p>

The office never keeps the whole test output: only the counts and up to 10 failures. Secrets in the command, the failures, the plan and the checklist are masked, and the checklist, the failures and the plan text never reach the disk. The README's [What is stored](../README.md#what-is-stored) has the details.

## What changed

The Changes (Mudanças) tab lists the files the agent changed in the session, the last one first, with the lines added and removed. A click on a file opens its diff, with the number of each line. What the subagents changed counts for the main agent and shows in each one's own sheet too.

- **Two sessions in the same file.** When two open sessions change the same file within 30 minutes of each other, both get the ⇄ sign on the map and a dot on the tab, and the file says who else is in it. The office can also [call you outside the tab](#notices-outside-the-tab). The same file in two worktrees does not count, because those are two copies.
- **In the island sheet.** The section Changes of the sessions (Mudanças das sessões) adds up what the project's sessions changed and lists the files where they met.
- **What does not show.** The diff comes from Claude Code's editing tools; the office does not open the projects' folders. A file changed by a terminal command, such as `sed -i` or a script, is left out. Codex does not report what it changes.
- **Big changes.** Up to 400 lines of each edit are kept, and up to 8,000 of each session; the oldest lose their lines first. The totals count everything.

## Sending messages

In sessions opened from the office, a message arrives right away. In sessions you opened in the terminal, a message written in the agent sheet waits in a queue and reaches the agent when it finishes its current turn: instead of stopping, it reads the message and carries on. A session that is already stopped, waiting for you in the terminal, only gets the message at the end of its next turn, because hooks cannot wake up a stopped session.

## Project memory

The office keeps short notes for each project: decisions, conventions, commands that work and pitfalls. Every worktree of a project shares one memory, as it shares one island.

- **In the session.** Every new session of the project, opened in the terminal or from the office, receives at the start the pinned notes and the most recent ones, up to about 9,500 characters. They reach the model as information, not orders.
- **By the agent.** With the office's plugin, the agent has the tools `memoria_buscar` (search), `memoria_salvar` (save) and `memoria_esquecer` (forget), the skill `/orquestra-office:memoria`, which explains when to use each, and `/orquestra-office:passar-o-bastao`, which leaves a handover for the next session. The `memorialista` agent reviews a session and tidies the memory.
- **From Claude Code itself.** What Claude Code remembers of each project on its own, in `~/.claude/projects/<project>/memory`, shows on the same screen and in the agent's search. The office only reads those notes: Claude Code writes them and already hands them to the sessions. To change or delete one, ask an agent of the project.
- **On the Memory screen.** The Memory (Memória) button at the top opens every project's memory. Filter by project and by kind of note, and search the titles, texts and tags, with or without accents. The map draws the notes as a brain:
  - projects are the big nodes, and notes sit around their project;
  - notes that name another with `[[Title]]` are tied together;
  - notes with the same tag meet at it.

  Drag to move, use the wheel to zoom and click a note to read, edit, pin or forget it. Clicking a project filters by it, and clicking a tag searches for it. The list beside it holds the same notes, for the keyboard and screen readers; on a phone, the screen is just the list.
- **In the island sheet.** The Project memory (Memória do projeto) section shows how many notes the project has and opens the screen filtered to it.
- Each note says who wrote it: an agent, a person or Claude Code. Secrets are masked before saving and, in Claude Code's notes, before showing. The limits are 300 notes per project and 4,000 characters per note.

## Agents and skills

The Agents and skills (Agentes e skills) button at the top opens the list of what a session of each project has at hand. The search (Ctrl K) opens the screen too.

- **Project:** choose the room. The list joins what belongs only to the project with what every project shares, grouped by where it comes from: **From the project** (`.claude/agents`, `.claude/skills`, `.agents/skills` and `.codex/agents` in the project folder), **Yours** (the same folders in your user folder) and **Plugin** (what each installed plugin that is turned on brings).
- **Search** looks in the name, the description and the folder or plugin. The filters tell agents from skills and one origin from another, each with its count.
- **The chosen item** shows what it does, when to use it, where it lives and how to call it in a session, with a copy button: `/name` for a skill and `@agent-name` for a Claude Code agent. In Codex, a skill is called with `$name`.

The arrow keys walk the list from the search field.

The list is rebuilt every time a Claude Code session starts, without delaying the session's start: a project shows up on the screen after the first session opened in it. From each file the hook reads only the name and the description in the header, never the instructions. Closing the room deletes the project's list.

## Project documentation

The Documentation (Documentação) button at the top opens each project's Markdown documents, to read without leaving the office. The search (Ctrl K) opens the screen too, and a click on a bookcase in the reading room opens it at that project.

- **Project:** choose the room. **Search** looks in the title, the file name and inside the text, shows the line it found and opens the document there.
- **Reading:** a link to another document of the project opens right there, with a button to go back. On this page (Nesta página) lists the sections and marks the one on screen.
- **What goes in:** the `.md` and `.mdx` files at the root of the project and in the `docs`, `doc` and `documentation` folders, up to 300 documents and 1.5 MB per project. From a file over 200 KB, only the beginning goes in.
- **Bookcases:** there are five. With more projects than that, the ones with someone in them stay, then the most recent.

The documents are read again every time a Claude Code session starts, without delaying the session's start: a project shows up in the library after the first session opened in it, and a change shows up at the next session. Secrets are masked before saving. Files that git ignores go in too. Closing the room deletes the documents kept in the office, never the project's own.

## Plugins

With the runner on, the Plugins button at the top opens the screen of Claude Code's plugins:

- **Installed (Instalados):** each plugin with a switch to turn it on and off, and how many agents and skills it brings. See (Ver) opens the list of them on the [Agents and skills](#agents-and-skills) screen. The office's own plugin comes first.
- **Discover (Descobrir):** a search over the marketplaces you already added, with Install (Instalar). Installing runs `claude plugin install` for your user and applies from the next session on. A plugin runs code on your machine, so install only from people you trust.
- **Add another marketplace (Adicionar outro marketplace):** a GitHub repository (`owner/repo`) or an https address.

If the office's plugin is not installed, sessions opened by the runner load it anyway, straight from this repository.

## Opening sessions from the office

Hooks only observe a session you opened in the terminal. For a live terminal and instant messages, the office has to own the session. The runner does that: a small Node process with no dependencies that runs on your machine, outside Docker.

```bash
node orquestra.mjs runner
```

The install command, `node orquestra.mjs`, already starts it in the background, and `node orquestra.mjs autostart` makes it start with the computer. With the runner on, the page shows New session (Nova sessão) at the top and in each island sheet. You give the project folder and the first message, and the runner opens Claude Code in that folder in streaming mode. The agent sheet then shows the live terminal (text arrives while the agent writes), Interrupt (Interromper) and End session (Encerrar sessão). Permission requests from these sessions reach the office like any other.

- It is Claude Code in non-interactive mode, not the terminal UI: there are no slash commands and no Claude Code interface, only the conversation.
- The runner listens on `127.0.0.1:8421` and only serves requests that carry one of its tokens. A paired page gets the token on its own: it asks the runner for a challenge, the collector signs the challenge with the secret, and the runner exchanges the signature for a 12-hour token. Any other process on the machine, without the secret, cannot open a session or send a message.
- Variables: `OFFICE_RUNNER_PORT`, `OFFICE_ORIGINS`, `CLAUDE_BIN`, `OFFICE_RUNNER_MODEL`, `OFFICE_SECRET_FILE` (default `~/.orquestra-office/secret`) and `CLAUDE_CONFIG_DIR`, the same one Claude Code uses, if your folder is not `~/.claude`.
- Sessions opened by the runner end when the runner stops. You can go on with each one later, as described below.

### Going on with a closed conversation

With the folder filled in, the New session (Nova sessão) screen lists its recent conversations, up to 20, with the title, when it was and the git branch. Choose one, write the next message and click Continue conversation (Continuar conversa): Claude Code resumes the same session, with everything it already knew.

- Conversations from the terminal, from VS Code and from the office are all there. Codex ones are not.
- A conversation that is open now (aberta agora) shows in the list but cannot be chosen, so that two processes never write to the same record. If it is in the office, See sheet (Ver ficha) takes you to the agent.
- The list only shows conversations that started in the folder you gave. One that started in a subfolder shows when you give the subfolder.

## Usage, tokens and cost

Claude Code only hands these numbers to the terminal status line. The installer sets up the office status line (`hooks/office-statusline.mjs`), which passes the numbers on to the collector and shows the model, the 5-hour and weekly usage and the session cost in the terminal.

- The 5-hour and weekly windows show in the top corner of the page, one ring per account. They only exist for claude.ai subscribers, and only after the session's first reply.
- Tokens and cost for the day are under "Today on this island" (Hoje nesta ilha), in each island sheet, and count what was spent while the office was on. The cost is Claude Code's own estimate, at list price.
- If you already have a status line of your own, the installer leaves it alone and tells you. Without the office status line, these numbers stay empty.

## Life in the office

The character reacts to what the agent is doing and moves around the Sede.

| The agent is | The character |
|---|---|
| editing a file | types |
| reading or searching the code | reads a sheet of paper, head moving from side to side |
| running a command | leans back and watches, with the terminal bubble |
| searching the web | looks around, with the globe bubble |
| starting to think about your prompt | hand on chin, with the three dots |
| delegating to a subagent | points at the colleague |
| organizing the task list | writes, with the list bubble |
| with a tool that failed | shakes its head |
| asking for permission or with a question | raises a hand, with the exclamation or question mark bubble; after 30 seconds with no answer, goes to stand in line in your room, request in hand |
| stopped with an error | facepalms; after 10 seconds, goes to look at the racks in the server room |
| just finished the turn | leans back in the chair for a few seconds, with the check mark bubble |
| on break or waiting for your reply | gets up for a coffee in the pantry, then follows the free-time routine |
| idle | goes to the lounge sofa, then follows the free-time routine |
| ended | leaves through the front door |

**Whoever is working stays seated.** Only free time, a long wait for you or an error takes someone out of the chair. In the line in your room, whoever has waited the longest stands first; it holds five, and the others wait at the desk. The server room holds three. If work arrives for someone far from the desk, they hurry back. If desks move (a subagent arrives or leaves), whoever was seated shows up at the new desk without getting up.

Characters on break, waiting for your reply or idle do not stand still. After leaning back at the desk for a moment, each one switches activity every 30 to 55 seconds, at its own pace and order, and no two take the same spot, even from different projects:

- coffee in the pantry or water at the water cooler;
- looking out of the pantry window;
- writing on the meeting room whiteboard or sitting at the meeting table;
- ping-pong in the game room, always in pairs and for a minute and a half, the arcade machine, or resting on the beanbag;
- napping on the lounge sofa;
- watering the plants;
- getting a snack from the vending machine in the pantry;
- reading at the table or in an armchair of the reading room, or looking for a book on the shelves;
- getting some air on a bench in the yard;
- stretching at their own desk, when every spot is taken.

The activities are the same for every project, whatever the island theme.

Each character has a temperament of its own, fixed per agent: how long it stays seated after finishing, how often it switches activity, its walking speed, its typing and blinking rhythm. That is why nobody moves in sync with the colleague next to them. Also:

- **Thought bubbles.** Now and then a thought bubble appears above the tag, tied to what the character is doing: the file it edits, the command it runs, the colleague it delegated to, or the coffee and the window during free time. At most three are visible at once, always the most recent.
- **Desk gestures.** Characters working at the desk pause for a moment from time to time: look to the side, stretch the neck, scratch the head, sip coffee, lean back with hands behind the head or rub their eyes.
- **Blinking.** Everyone blinks, except whoever is napping.

### Conversations

Characters talk to each other, with speech bubbles, one at a time, facing whoever is listening:

- **Delegation.** When a subagent starts, the main agent turns to it and hands over the task, and the subagent answers. Both stay seated, because they are working.
- **Hand-off.** When the subagent finishes, it carries the result to the main agent's desk, says it is done, hears the thanks and only then leaves through the door. If the main agent is not at the desk, the subagent leaves right away.
- **Free-time chat.** Idle characters who stop near someone in the same area (at the coffee machine, on the sofa, in the game room) start a conversation, including with people from other projects. Partitions separate conversations: someone in the pantry does not talk to someone in the game room, even leaning on the same wall. The chat goes on while they stay together, changing topic from time to time.

Characters in a conversation show no thought bubble.

Whoever arrives after the Sede is already open comes in through the reception and walks to the desk. Everyone walks along the corridors, never through walls, partitions, islands or furniture. With "reduce motion" turned on in the system, nobody walks: each character appears directly in place, whoever needs you or stopped with an error stays at the desk, the staff stays at its first post, the robots stay parked on a clean floor, the fountain, the trees and the flag hold still and the rack lights do not blink.

## How the installers change your configuration

The two installers, `hooks/install-claude-hooks.mjs` and `hooks/install-codex-notify.mjs`, only touch what the office wrote. The exact commands are recorded in `orquestra-office.json`, in the same folder as the configuration, and a hook of yours that merely looks like the office's stays where it is. They can run again without duplicating anything and, when there is nothing to change, they neither write nor back up. Codex accepts a single `notify`. If you already have one, such as the Codex app's for computer use, the installer does not delete it: the office runs `hooks/office-codex-notify.mjs` instead, which reports to the office and then hands the same turn to your command, without a shell. With `--remove`, your command is back on its own. A `notify` that is not written on one line as a list of strings stays as it is, and the installer tells you.

- **Backup.** Before writing, each installer copies the file to `settings.json.bak-<date>` or `config.toml.bak-<date>` and keeps only the three latest backups. The copy is complete: if the `env` block of your `settings.json` has tokens or passwords, so does the backup. On macOS and Linux the backup is readable only by your user; on Windows it inherits the folder's permissions.
- **Writing.** The file is replaced in one go, and a `settings.json` that is a symlink stays a symlink. If Claude Code saves the file while the installer runs, nothing is written and the installer asks you to run it again.
- **Address.** Hooks talk to `http://127.0.0.1:8420`; the name `orquestra.localhost` is only for the browser (see [Pair your browser](../README.md#pair-your-browser)). To use another port, set `OFFICE_URL` before installing, with an address on this machine (`127.0.0.1` or `[::1]`) and no path. `localhost` becomes `127.0.0.1`, because on Windows it resolves to `::1` first, where another process could be listening. That also applies to the `--office-url` written by an earlier install; the activity `curl` only changes when you reinstall. An address on another machine requires `--allow-remote-office` and `https://`, because hooks send commands and tool output there. The address is written into every command (the activity `curl` and the `--office-url` of `office-session-start.mjs`, `office-statusline.mjs` and `office-decision.mjs`), and the secret's path into the `office-decision.mjs` command. None of them reads `OFFICE_URL` during the session, because a project's `.claude/settings.json` can set environment variables and send the token somewhere else. A command written by an earlier version, without `--office-url`, uses the default until you reinstall.
- **Folder.** The path of the office folder and of the secret go inside the written command, so the installer refuses a path with characters the shell interprets, such as `$`, a backtick, quotes or `;`.
- **Secret.** The installer creates `~/.orquestra-office/secret` when it is missing and never overwrites it; `--rotate-secret` replaces the key (see [Pair your browser](../README.md#pair-your-browser)). When run in a terminal, the Claude Code installer finishes by opening the paired office, if the collector answers.
