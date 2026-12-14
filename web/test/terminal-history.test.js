import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { outputToneOf } from "../scripts/domain/terminal/output-tone.js";
import { formatShellSteps, shellCommandOf, splitShellSteps } from "../scripts/domain/terminal/shell-steps.js";
import { shellSummaryOf } from "../scripts/domain/terminal/shell-summary.js";
import { commandIntentOf } from "../scripts/domain/terminal/command-intent.js";
import { PROGRAM_INTENTS, SUBCOMMAND_INTENTS } from "../scripts/data/command-programs.js";
import { COMMAND_INTENTS } from "../scripts/data/text/pt-br/command-intents.js";
import { splitFrontMatter } from "../scripts/domain/terminal/front-matter.js";
import { textPreviewOf } from "../scripts/domain/terminal/text-preview.js";
import { BLOCK, TOOL_STATE } from "../scripts/domain/terminal/history-block-kinds.js";
import { historyBlocks, readCountsOf } from "../scripts/domain/terminal/history-blocks.js";
import { linePreviewOf, linesOf } from "../scripts/domain/terminal/line-preview.js";
import { splitFilePath } from "../scripts/domain/terminal/file-path.js";
import { changeCountsOf } from "../scripts/domain/terminal/change-counts.js";
import { askedQuestionsOf, hasAskedQuestions } from "../scripts/domain/terminal/asked-questions.js";
import { splitHighlightedLines } from "../scripts/view/terminal/highlighted-lines.js";

const tool = (toolName, extra = {}) => ({ kind: "tool", toolName, at: 1, detail: "", ...extra });
const shapeOf = (blocks) => blocks.map((block) => (block.type === BLOCK.GROUP ? `group(${block.items.length})` : block.entry.kind));

describe("a command in the history", () => {
  it("leaves the moves to the working folder out of its steps and names the folder by its last parts", () => {
    const { folder, steps } = shellCommandOf("cd C:/projects/orquestra-wt/ORQ-203; cd \"specs dir\" && npm test -- --watch=false");
    assert.equal(folder, "specs dir");
    assert.deepEqual(steps.map((step) => step.text), ["npm test -- --watch=false"]);
    assert.equal(shellCommandOf("cd C:\\a\\b\\c && ls").folder, "b/c");
  });

  it("splits where the shell runs the next step, but not inside quotes or $( )", () => {
    const { steps, programs } = shellCommandOf("sed -i 's/a;b/c/' f.md && grep -n x f.md | cut -c1-80; echo \"$(date | tr a b)\"");
    assert.deepEqual(steps.map((step) => step.joiner), ["&&", "|", ";", ""]);
    assert.deepEqual(programs, ["sed", "grep", "cut", "echo"]);
  });

  it("leaves a move to another folder in the middle of the chain out of its programs", () => {
    assert.deepEqual(shellCommandOf("sed -i 's/a/b/' x.rs && cd ../.. && cargo test").programs, ["sed", "cargo"]);
  });

  it("counts a heredoc script only for the step that leads the row", () => {
    assert.equal(shellSummaryOf("mkdir -p src && cat > src/a.rs <<'EOF'\nfn a() {}\nEOF").scriptLineCount, null);
    assert.equal(shellSummaryOf("python - <<'EOF'\nprint(1)\nEOF").scriptLineCount, 1);
  });

  it("names the programs inside a loop, not the loop's keywords", () => {
    assert.deepEqual(shellCommandOf("for id in $(ls); do grep -q x $id || echo no; done").programs, ["grep", "echo"]);
  });

  it("keeps a heredoc inside the step that reads it, and counts its lines", () => {
    const { steps } = shellCommandOf("python -I - <<'EOF'\nimport re\nprint(1)\nEOF\nls");
    assert.deepEqual(steps.map((step) => step.text), ["python -I - <<'EOF'", "ls"]);
    assert.equal(steps[0].script.lineCount, 2);
  });

  it("is written one step per line, with each pipe under the step it reads from", () => {
    const { steps } = shellCommandOf("a && b | c; d");
    assert.equal(formatShellSteps(steps), "a &&\nb\n  | c;\nd");
  });

  it("is summed up by its first step, the script it feeds and the other programs it runs", () => {
    const summary = shellSummaryOf("cd C:/x/ORQ-203 && grep -n a f | sort | uniq -c; grep b g");
    assert.deepEqual([summary.headline, summary.folder, summary.otherStepCount, summary.otherPrograms, summary.scriptLineCount, summary.intent],
      ["grep -n a f", "x/ORQ-203", 3, ["sort", "uniq", "grep"], null, { intentId: "search", subject: "a" }]);
    assert.equal(shellSummaryOf(undefined).headline, "");
  });
});

describe("the tone of an output line", () => {
  it("marks lines that say they failed or passed, and leaves counts alone", () => {
    assert.equal(outputToneOf("✖ serves the office page (12.4ms)"), "bad");
    assert.equal(outputToneOf("error[E0308]: mismatched types"), "bad");
    assert.equal(outputToneOf("✔ parses the plan"), "good");
    assert.equal(outputToneOf("ℹ fail 0"), null);
  });
});

describe("the blocks of the history", () => {
  it("puts reads and searches in a row into one group, and leaves a lone read alone", () => {
    const entries = [tool("Read"), tool("Grep"), tool("Glob"), tool("Bash"), tool("Read"), { kind: "reply", text: "ok", at: 2 }];
    assert.deepEqual(shapeOf(historyBlocks(entries)), ["group(3)", "tool", "tool", "reply"]);
  });

  it("keeps a failed read out of the group, so it stays in sight", () => {
    const entries = [tool("Read"), tool("Read", { result: "failed" }), tool("Read")];
    assert.deepEqual(shapeOf(historyBlocks(entries)), ["tool", "tool", "tool"]);
  });

  it("reads the result of a tool, and a tool with no result is running only until its turn ends", () => {
    const entries = [tool("Bash", { toolUseId: "a", result: "ok" }), tool("Bash", { toolUseId: "b" }), { kind: "reply", text: "x" }, tool("Bash", { toolUseId: "c" }), tool("Bash")];
    const states = historyBlocks(entries).filter((block) => block.entry.kind === "tool").map((block) => block.state);
    assert.deepEqual(states, [TOOL_STATE.OK, TOOL_STATE.UNKNOWN, TOOL_STATE.RUNNING, TOOL_STATE.UNKNOWN]);
  });

  it("counts each read tool of a group in the order it first appears", () => {
    const items = [tool("Grep"), tool("Read"), tool("Grep")].map((entry) => ({ entry }));
    assert.deepEqual(readCountsOf(items), [{ toolName: "Grep", count: 2 }, { toolName: "Read", count: 1 }]);
  });
});

describe("the YAML block at the top of a Markdown file", () => {
  it("becomes fields apart from the text", () => {
    assert.deepEqual(splitFrontMatter("---\nstatus: rascunho\ncriado: \"13/12\"\n---\n\n# Plano"), {
      fields: [{ key: "status", value: "rascunho" }, { key: "criado", value: "13/12" }],
      body: "# Plano",
    });
  });

  it("is left alone when the file does not open with one or never closes it", () => {
    assert.deepEqual(splitFrontMatter("# Plano\n---"), { fields: [], body: "# Plano\n---" });
    assert.deepEqual(splitFrontMatter("---\nstatus: x"), { fields: [], body: "---\nstatus: x" });
  });
});

describe("the preview of a closed report", () => {
  it("is its first prose line, without headings, tables or Markdown marks", () => {
    assert.equal(textPreviewOf("## T100\n\n| a | b |\n- as **14 chaves** estão em `pt-br.json`, ver [o plano](plan.md)"), "as 14 chaves estão em pt-br.json, ver o plano");
    assert.equal(textPreviewOf(undefined), "");
  });
});

describe("what a command does, in words", () => {
  const intentOf = (command) => commandIntentOf(splitShellSteps(command)[0]);
  const cases = [
    ["sed -n 135,150p src/session_rules.rs", { intentId: "readPart", subject: "session_rules.rs" }],
    ["sed -i 's/a/b/' src/agents/mod.rs", { intentId: "editInPlace", subject: "mod.rs" }],
    ["grep -n \"language\\|with_session\" tasks.md", { intentId: "search", subject: "language | with_session" }],
    ["rg -t rust \"impl X\" src", { intentId: "search", subject: "impl X" }],
    ["rg \"impl A for|impl B for\" --type rust", { intentId: "search", subject: "impl A for | impl B for" }],
    ["grep -E \"^(warning|error)\" out.txt", { intentId: "search", subject: "^(warning | error)" }],
    ["mkdir -p server agents/session_folder", { intentId: "makeFolders", subject: "server, session_folder" }],
    ["head -n 20 docs/plan.md", { intentId: "read", subject: "plan.md" }],
    ["cat a.rs b.rs c.rs d.rs", { intentId: "read", subject: "a.rs, b.rs +2" }],
    ["cargo clippy -p domain --all-targets -- -D warnings", { intentId: "lint", subject: null }],
    ["pnpm run build", { intentId: "runScript", subject: "build" }],
    ["git status --short", { intentId: "gitStatus", subject: null }],
    ["git stash pop", { intentId: "gitOther", subject: "stash" }],
    ["python - <<'E'\nprint(1)\nE", { intentId: "script", subject: "Python" }],
    ["node scripts/build.mjs", { intentId: "runFile", subject: "build.mjs" }],
    ["curl -s https://api.github.com/repos", { intentId: "request", subject: "api.github.com" }],
  ];
  for (const [command, expected] of cases) {
    it(`reads ${command.split("\n")[0]}`, () => assert.deepEqual(intentOf(command), expected));
  }

  it("has a phrase for every intent a program or a subcommand points to", () => {
    const intentIds = [...Object.values(PROGRAM_INTENTS), ...Object.values(SUBCOMMAND_INTENTS).flatMap(Object.values), "script", "runFile", "readPart", "editInPlace", "gitOther", "docker"];
    assert.deepEqual(intentIds.filter((intentId) => !Object.hasOwn(COMMAND_INTENTS, intentId)), []);
  });

  it("says nothing of a program it does not know, so the row keeps the command", () => {
    assert.equal(intentOf("xtask layers --check"), null);
    assert.equal(intentOf("sed 's/a/b/' f"), null);
  });
});

describe("a message with attachments", () => {
  it("tells the agent each name and path, and the history gets the text and the names back", async () => {
    const { messageWithAttachments, splitAttachments } = await import("../scripts/domain/composer/attachment-message.js");
    const attachments = [{ name: "tela.png", path: "C:/Users/ana/.orquestra-office/attachments/1a2b-tela.png" }];
    const message = messageWithAttachments("  veja o erro  ", attachments);
    assert.equal(message, "veja o erro\n\nAnexos (abra cada um pelo caminho):\n- tela.png: C:/Users/ana/.orquestra-office/attachments/1a2b-tela.png");
    assert.deepEqual(splitAttachments(message), { text: "veja o erro", attachments: [{ name: "tela.png", fileName: "1a2b-tela.png" }] });
    assert.deepEqual(splitAttachments(messageWithAttachments("", attachments)).text, "");
    assert.equal(messageWithAttachments("só texto", []), "só texto");
  });

  it("only takes images, PDFs and text files up to 8 MB, six per message", async () => {
    const { attachmentProblemOf } = await import("../scripts/domain/composer/attachment-check.js");
    assert.equal(attachmentProblemOf({ name: "a.PNG", size: 10 }, 0), null);
    assert.equal(attachmentProblemOf({ name: "a.exe", size: 10 }, 0), "type");
    assert.equal(attachmentProblemOf({ name: "a.pdf", size: 9 * 1024 * 1024 }, 0), "size");
    assert.equal(attachmentProblemOf({ name: "a.md", size: 10 }, 6), "count");
  });
});

describe("the message box of a session with the office's mod", () => {
  it("offers model and effort, switched by slash command, and no permission mode", async () => {
    const { renderComposer } = await import("../scripts/view/sheet/composer-view.js");
    const html = renderComposer({ agentName: "Ana", hint: "Chega na hora, no meio do turno.", hasMod: true });
    assert.match(html, /data-session-option="model" data-route="command"/);
    assert.match(html, /data-session-option="effort" data-route="command"/);
    assert.doesNotMatch(html, /data-session-option="mode"/);
    assert.doesNotMatch(renderComposer({ agentName: "Ana", hint: "x" }), /data-session-option/);
  });
});

describe("a long part of a tool in the history", () => {
  it("shows its first and last lines closed, and the middle on request", () => {
    assert.deepEqual(linePreviewOf(20, { head: 2, tail: 5 }), { headEnd: 2, tailStart: 15, hiddenCount: 13 });
    assert.deepEqual(linePreviewOf(20, { head: 4 }), { headEnd: 4, tailStart: 20, hiddenCount: 16 });
  });

  it("shows whole what would hide a single line", () => {
    assert.equal(linePreviewOf(8, { head: 2, tail: 5 }).hiddenCount, 0);
    assert.equal(linePreviewOf(3, { head: 4 }).hiddenCount, 0);
  });

  it("counts the lines of a text without the break that ends it", () => {
    assert.deepEqual(linesOf("a\nb\n"), ["a", "b"]);
    assert.deepEqual(linesOf(""), []);
  });

  it("keeps each line of highlighted code whole, reopening a span that crosses lines", () => {
    const lines = splitHighlightedLines('<span class="c">/* a\nb */</span> x\ny');
    assert.deepEqual(lines, ['<span class="c">/* a</span>', '<span class="c">b */</span> x', "y"]);
  });
});

describe("a file a tool touched", () => {
  it("is named by the file first and the folder after", () => {
    assert.deepEqual(splitFilePath("collector/test/paths.js"), { name: "paths.js", folder: "collector/test" });
    assert.deepEqual(splitFilePath("C:\\a\\b.md"), { name: "b.md", folder: "C:/a" });
    assert.deepEqual(splitFilePath("README.md"), { name: "README.md", folder: "" });
  });

  it("counts the lines an edit added and removed, and all lines of a written file", () => {
    assert.deepEqual(changeCountsOf("diff", "- a\n+ b\n+ c\n d"), { added: 2, removed: 1 });
    assert.deepEqual(changeCountsOf("code", "a\nb\nc\n"), { added: 3, removed: 0 });
  });

  it("does not count a file of which only the start was kept", () => {
    assert.equal(changeCountsOf("code", `${"x".repeat(2_100)}…`), null);
    assert.equal(changeCountsOf("code", ""), null);
  });
});

describe("a question an agent asked", () => {
  const questions = [
    { question: "Onde fica o time?", header: "Lugar", multiSelect: false, options: [{ label: "Local", description: "No projeto" }, { label: "Plugin" }] },
    { question: "O que entra?", header: "Itens", multiSelect: true, options: [{ label: "Agents" }, { label: "Skills" }, { label: "Hooks" }] },
  ];
  const picked = (asked) => asked.options.filter((option) => option.isPicked).map((option) => option.label);

  it("marks the option each answer picked, several in a multiple choice", () => {
    const asked = askedQuestionsOf(tool("AskUserQuestion", { questions, answers: ["Plugin", "Agents, Hooks"] }));
    assert.deepEqual(asked.map(picked), [["Plugin"], ["Agents", "Hooks"]]);
    assert.deepEqual(asked.map((item) => item.isOwnAnswer), [false, false]);
    assert.equal(asked[0].options[0].description, "No projeto");
  });

  it("keeps an answer typed instead of an option, and picks nothing while unanswered", () => {
    const asked = askedQuestionsOf(tool("AskUserQuestion", { questions, answers: ["Os dois"] }));
    assert.deepEqual([asked[0].isOwnAnswer, asked[0].answer, picked(asked[0])], [true, "Os dois", []]);
    assert.deepEqual([asked[1].isOwnAnswer, picked(asked[1])], [false, []]);
  });

  it("reads the questions of a history kept before they came apart, from the raw input", () => {
    const old = tool("AskUserQuestion", { detail: JSON.stringify({ questions }, null, 2) });
    assert.deepEqual(askedQuestionsOf(old).map((item) => item.header), ["Lugar", "Itens"]);
    assert.equal(hasAskedQuestions(old), true);
  });

  it("has nothing to show for a raw input that was cut or another tool", () => {
    assert.equal(hasAskedQuestions(tool("AskUserQuestion", { detail: `${JSON.stringify({ questions }).slice(0, 40)}…` })), false);
    assert.equal(hasAskedQuestions(tool("Bash", { detail: JSON.stringify({ questions }) })), false);
  });
});
