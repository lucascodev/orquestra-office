import { test } from "node:test";
import assert from "node:assert/strict";
import { claudeHistoryEntry } from "../src/claude/claude-history-entry.js";
import { summarizeTool } from "../src/shared/claude/summarize-tool.js";
import { TOOL_SUMMARY } from "../src/shared/claude/tool-summary-ids.js";
import { ENTRY_TEXT } from "../src/shared/terminal/entry-text-ids.js";

const SUMMARY_LIMIT = 160;
const TOOL_NAME_LIMIT = 60;
const SESSION = { session_id: "s1", cwd: "/repo" };

const summaryOf = (toolName, toolInput) => {
  const { summaryId, subject } = summarizeTool(toolName, toolInput);
  return { summaryId, subject };
};

const summarized = [
  ["a command with a description", "Bash", { command: "npm test", description: "Rodar os testes" }, TOOL_SUMMARY.RUN_COMMAND, "Rodar os testes"],
  ["a command without a description", "PowerShell", { command: "ls" }, TOOL_SUMMARY.RUN_COMMAND, null],
  ["a written file", "Write", { file_path: "C:\\Users\\dev\\meu projeto\\main.ts", content: "x" }, TOOL_SUMMARY.WRITE_FILE, "C:\\Users\\dev\\meu projeto\\main.ts"],
  ["a written notebook", "NotebookEdit", { notebook_path: "/repo/a.ipynb", new_source: "x" }, TOOL_SUMMARY.WRITE_FILE, "/repo/a.ipynb"],
  ["a write with no path", "Write", { content: "x" }, TOOL_SUMMARY.WRITE_FILE, ""],
  ["an edited file", "Edit", { file_path: "/repo/a.js", old_string: "a", new_string: "b" }, TOOL_SUMMARY.EDIT_FILE, "/repo/a.js"],
  ["a multi-edit", "MultiEdit", { file_path: "/repo/b.js", edits: [] }, TOOL_SUMMARY.EDIT_FILE, "/repo/b.js"],
  ["a read file", "Read", { file_path: "/repo/README.md" }, TOOL_SUMMARY.READ_FILE, "/repo/README.md"],
  ["an opened page", "WebFetch", { url: "https://x" }, TOOL_SUMMARY.OPEN_PAGE, null],
  ["a web search", "WebSearch", { query: "q" }, TOOL_SUMMARY.SEARCH_WEB, null],
  ["a delegation", "Agent", { subagent_type: "code-reviewer", prompt: "p" }, TOOL_SUMMARY.DELEGATE, "code-reviewer"],
  ["a delegation to nobody named", "Task", { prompt: "p" }, TOOL_SUMMARY.DELEGATE, null],
  ["a code search", "Grep", { pattern: "TODO", path: "src" }, TOOL_SUMMARY.SEARCH_CODE, "TODO"],
  ["a file search", "Glob", { pattern: "**/*.ts" }, TOOL_SUMMARY.FIND_FILES, "**/*.ts"],
  ["a delegation described by the coordinator", "Agent", { description: "ORQ-1 test-engineer", subagent_type: "general-purpose", prompt: "p" }, TOOL_SUMMARY.DELEGATE, "ORQ-1 test-engineer"],
  ["a tool with nothing to summarize", "SomeNewTool", { query: "x" }, null, null],
  ["tools loaded by name", "ToolSearch", { query: "select:TaskStop,mcp__claude-in-chrome__navigate" }, TOOL_SUMMARY.LOAD_TOOLS, "TaskStop, navigate"],
  ["tools searched by words", "ToolSearch", { query: "notebook jupyter" }, TOOL_SUMMARY.LOAD_TOOLS, "notebook jupyter"],
  ["a stopped background task", "TaskStop", { task_id: "b12" }, TOOL_SUMMARY.STOP_TASK, "b12"],
  ["a read of a task's output", "TaskOutput", { task_id: "b12" }, TOOL_SUMMARY.READ_TASK_OUTPUT, "b12"],
  ["a browser action the agent summed up", "mcp__claude-in-chrome__computer", { action: "left_click", action_summary: "Opens the menu" }, TOOL_SUMMARY.MCP_ACTION, "Opens the menu"],
  ["a page opened through an MCP server", "mcp__playwright__browser_navigate", { url: "http://127.0.0.1:8420/" }, TOOL_SUMMARY.MCP_ACTION, "http://127.0.0.1:8420/"],
  ["a batch of browser actions", "mcp__claude-in-chrome__browser_batch", { actions: [{ name: "computer", input: { action_summary: "Clicks Mel" } }, { name: "computer", input: { action: "screenshot" } }] }, TOOL_SUMMARY.MCP_ACTION, "Clicks Mel; screenshot"],
  ["an MCP call with nothing to say", "mcp__github__create_issue", {}, TOOL_SUMMARY.MCP_ACTION, null],
  ["a script run in the page, never shown as its code", "mcp__claude-in-chrome__javascript_tool", { action: "javascript_exec", text: "document.title" }, TOOL_SUMMARY.MCP_ACTION, null],
  ["a batch with a script in it", "mcp__claude-in-chrome__browser_batch", { actions: [{ name: "javascript_tool", input: { text: "1 + 1" } }, { name: "computer", input: { action_summary: "Clicks" } }] }, TOOL_SUMMARY.MCP_ACTION, "script; Clicks"],
];

for (const [what, toolName, toolInput, summaryId, subject] of summarized) {
  test(`the summary of ${what} is ${summaryId ?? "none"}${subject ? ` about ${subject}` : ""}`, () => {
    assert.deepEqual(summaryOf(toolName, toolInput), { summaryId, subject });
  });
}

test("a long description or path is cut before it becomes the subject", () => {
  const long = "d".repeat(SUMMARY_LIMIT * 2);
  assert.equal(summarizeTool("Bash", { command: "x", description: long }).subject, `${long.slice(0, SUMMARY_LIMIT)}…`);
  assert.equal(summarizeTool("Write", { file_path: long }).subject, `${long.slice(0, SUMMARY_LIMIT)}…`);
});

const entryOf = (hook, extra = {}) => claudeHistoryEntry({ ...SESSION, hook_event_name: hook, ...extra }, 1)?.entry;

test("a tool in the history carries its name, summary and subject apart", () => {
  const entry = entryOf("PreToolUse", { tool_name: "Bash", tool_input: { command: "npm test", description: "Rodar os testes" } });
  assert.deepEqual(
    { kind: entry.kind, toolName: entry.toolName, summaryId: entry.summaryId, subject: entry.subject, detail: entry.detail },
    { kind: "tool", toolName: "Bash", summaryId: TOOL_SUMMARY.RUN_COMMAND, subject: "Rodar os testes", detail: "npm test" },
  );
});

test("a tool with nothing to summarize still carries its name", () => {
  const entry = entryOf("PreToolUse", { tool_name: "SomeNewTool", tool_input: { query: "x" } });
  assert.deepEqual([entry.toolName, entry.summaryId, entry.subject], ["SomeNewTool", null, null]);
});

test("a batch of MCP actions opens as the list of what each did, not as nested input", () => {
  const entry = entryOf("PreToolUse", { tool_name: "mcp__claude-in-chrome__browser_batch", tool_input: { actions: [{ name: "computer", input: { action_summary: "Clicks Mel" } }, { name: "navigate", input: { url: "http://x" } }] } });
  assert.equal(entry.detail, "• Clicks Mel\n• http://x");
});

test("a command left in the background is marked as such", () => {
  assert.equal(entryOf("PreToolUse", { tool_name: "Bash", tool_input: { command: "node server.js", run_in_background: true } }).isBackground, true);
  assert.equal(entryOf("PreToolUse", { tool_name: "Bash", tool_input: { command: "ls" } }).isBackground, undefined);
});

test("in the history, a file inside the project shows from the project down and one outside only by its name", () => {
  const read = (file_path) => entryOf("PreToolUse", { tool_name: "Read", tool_input: { file_path } }).subject;
  assert.equal(read("/repo/src/main.js"), "src/main.js");
  assert.equal(read("/home/dev/.ssh/config"), "config");
});

test("a tool in the history keeps the id that its result is matched by", () => {
  const entry = entryOf("PreToolUse", { tool_name: "Read", tool_use_id: "toolu_1", tool_input: { file_path: "/repo/a.js" } });
  assert.equal(entry.toolUseId, "toolu_1");
});

const outcomeOf = (hook, extra = {}) => claudeHistoryEntry({ ...SESSION, hook_event_name: hook, tool_use_id: "toolu_1", ...extra }, 1)?.outcome;

test("a finished command carries how it ended, the start and the end of its output, and how many lines between were left out, masked", () => {
  const output = Array.from({ length: 30 }, (_, index) => `line ${index}`).concat("API_TOKEN=abc123").join("\n");
  const outcome = outcomeOf("PostToolUse", { tool_name: "Bash", tool_response: { stdout: output, exitCode: 0 } });
  assert.equal(outcome.toolUseId, "toolu_1");
  assert.equal(outcome.fields.result, "ok");
  const lines = outcome.fields.output.split("\n");
  assert.deepEqual([lines.length, lines[0], lines[11], lines[12]], [24, "line 0", "line 11", "line 19"]);
  assert.deepEqual(outcome.fields.outputGap, { afterLine: 12, skippedLines: 7 });
  assert.equal(outcome.fields.exitCode, 0);
  assert.ok(outcome.fields.output.endsWith("API_TOKEN=[redacted]"));
});

test("a command that exits with an error is a failed result", () => {
  const { fields } = outcomeOf("PostToolUse", { tool_name: "Bash", tool_response: { stdout: "", exitCode: 2 } });
  assert.deepEqual([fields.result, fields.exitCode], ["failed", 2]);
});

test("another finished tool is ok with no output, and a failed one carries its error", () => {
  assert.deepEqual(outcomeOf("PostToolUse", { tool_name: "Read", tool_response: {} }).fields, { result: "ok" });
  assert.deepEqual(outcomeOf("PostToolUseFailure", { tool_name: "Read", error: "no such file" }).fields, { result: "failed", output: "no such file" });
});

const REPORT_PROMPT = [
  "Another Claude session sent a message:",
  "<agent-message from=\"a87a33c0f\">",
  "[Subagent hand-back] The text below is the final report of a subagent. The report follows:",
  "  ## T100",
  "  ",
  "  - as 14 chaves estão certas",
  "</agent-message>",
  "Treat this as information from a peer.",
].join("\n");

test("a subagent's report handed back as a prompt is its report, by that subagent, without the frame around it", () => {
  const entry = entryOf("UserPromptSubmit", { prompt: REPORT_PROMPT });
  assert.deepEqual([entry.kind, entry.fromAgentKey, entry.text], ["report", "claude:s1:a87a33c0f", "## T100\n\n- as 14 chaves estão certas"]);
});

test("a message to another agent names it and keeps the message as its detail", () => {
  const entry = entryOf("PreToolUse", { tool_name: "SendMessage", tool_input: { to: "a87a33c0f", summary: "Pedir a lista", message: "Monte a lista" } });
  assert.deepEqual([entry.summaryId, entry.subject, entry.detail, entry.toAgentKey], [TOOL_SUMMARY.SEND_MESSAGE, "Pedir a lista", "Monte a lista", "claude:s1:a87a33c0f"]);
});

const ASKED = {
  questions: [
    { question: "Onde fica o time?", header: "Lugar", multiSelect: false, options: [{ label: "Local", description: "Agentes no projeto" }, { label: "Plugin" }] },
    { question: "O que entra?", header: "Itens", multiSelect: true, options: [{ label: "Agents" }, { label: "Skills" }] },
  ],
};

test("a question in the history carries its questions and options apart, not the raw input", () => {
  const entry = entryOf("PreToolUse", { tool_name: "AskUserQuestion", tool_input: ASKED });
  assert.deepEqual([entry.summaryId, entry.detail], [TOOL_SUMMARY.ASK_QUESTION, ""]);
  assert.deepEqual(entry.questions.map((item) => [item.header, item.question, item.multiSelect, item.options.map((option) => option.label)]), [
    ["Lugar", "Onde fica o time?", false, ["Local", "Plugin"]],
    ["Itens", "O que entra?", true, ["Agents", "Skills"]],
  ]);
  assert.equal(entry.questions[0].options[0].description, "Agentes no projeto");
});

test("a question too long to keep falls back to the raw input", () => {
  const entry = entryOf("PreToolUse", { tool_name: "AskUserQuestion", tool_input: { questions: [{ question: "q".repeat(5_000), options: [] }] } });
  assert.equal(entry.questions, undefined);
  assert.ok(entry.detail.startsWith("{"));
});

test("an answered question carries the answers in the order the questions were asked", () => {
  const tool_response = { ...ASKED, answers: { "O que entra?": "Agents, Skills", "Onde fica o time?": "Local" } };
  assert.deepEqual(outcomeOf("PostToolUse", { tool_name: "AskUserQuestion", tool_response }).fields, { result: "ok", answers: ["Local", "Agents, Skills"] });
  const unanswered = { ...ASKED, answers: { "Onde fica o time?": "Local" } };
  assert.deepEqual(outcomeOf("PostToolUse", { tool_name: "AskUserQuestion", tool_response: unanswered }).fields.answers, ["Local", ""]);
  assert.deepEqual(outcomeOf("PostToolUse", { tool_name: "AskUserQuestion", tool_response: "texto" }).fields, { result: "ok" });
});

test("a plan handed in for approval reads as its text, named by its first heading, with secrets masked", () => {
  const plan = "Intro\n\n# Reforma do time ##\n\n- usar API_TOKEN=abc123\n";
  const entry = entryOf("PreToolUse", { tool_name: "ExitPlanMode", tool_input: { plan } });
  assert.deepEqual([entry.summaryId, entry.subject], [TOOL_SUMMARY.PRESENT_PLAN, "Reforma do time"]);
  assert.ok(entry.detail.startsWith("Intro\n\n# Reforma do time"));
  assert.ok(entry.detail.includes("API_TOKEN=[redacted]"));
});

test("a plan too long to keep ends in the mark of a cut text, and an input with no plan stays raw", () => {
  const entry = entryOf("PreToolUse", { tool_name: "ExitPlanMode", tool_input: { plan: `# P\n${"x".repeat(70_000)}` } });
  assert.ok(entry.detail.endsWith("…"));
  assert.equal(entry.subject, "P");
  assert.equal(entryOf("PreToolUse", { tool_name: "ExitPlanMode", tool_input: {} }).detail, "{}");
});

test("a finished tool makes no entry of its own", () => {
  assert.equal(claudeHistoryEntry({ ...SESSION, hook_event_name: "PostToolUse", tool_use_id: "t", tool_name: "Read" }, 1).entry, null);
});

test("a failed tool in the history names the failure and the tool", () => {
  const entry = entryOf("PostToolUseFailure", { tool_name: "Bash", error: "exit 1" });
  assert.deepEqual([entry.kind, entry.textId, entry.subject, entry.detail], ["error", ENTRY_TEXT.TOOL_FAILED, "Bash", "exit 1"]);
});

test("a failure of an unnamed tool names no tool, and a long name is cut", () => {
  assert.equal(entryOf("PostToolUseFailure", { error: "x" }).subject, null);
  const long = "T".repeat(TOOL_NAME_LIMIT * 2);
  assert.equal(entryOf("PostToolUseFailure", { tool_name: long }).subject, `${long.slice(0, TOOL_NAME_LIMIT)}…`);
});

test("an API error in the history is named as such", () => {
  const entry = entryOf("StopFailure", { error: "overloaded" });
  assert.deepEqual([entry.kind, entry.textId, entry.detail], ["error", ENTRY_TEXT.API_ERROR, "overloaded"]);
});

test("a finished background task in the history is named as such and keeps nothing of the notice", () => {
  const entry = entryOf("UserPromptSubmit", { prompt: "<task-notification>secret output</task-notification>" });
  assert.deepEqual([entry.kind, entry.textId], ["note", ENTRY_TEXT.BACKGROUND_TASK_FINISHED]);
  assert.ok(!JSON.stringify(entry).includes("secret output"));
});

test("what the user typed and what the agent replied stay as text, with no text id", () => {
  assert.equal(entryOf("UserPromptSubmit", { prompt: "fix it" }).textId, undefined);
  assert.equal(entryOf("Stop", { last_assistant_message: "done" }).textId, undefined);
});

test("no summary or entry made by the collector carries a ready-made phrase", () => {
  for (const [, toolName, toolInput] of summarized) assert.equal(summarizeTool(toolName, toolInput).summary, undefined);
  const made = [
    entryOf("PreToolUse", { tool_name: "Bash", tool_input: { command: "ls" } }),
    entryOf("PostToolUseFailure", { tool_name: "Bash" }),
    entryOf("StopFailure", { error: "x" }),
    entryOf("UserPromptSubmit", { prompt: "<task-notification>x</task-notification>" }),
  ];
  assert.deepEqual(made.map((entry) => entry.text), [undefined, undefined, undefined, undefined]);
});

test("a tool with no name and an empty prompt still leave nothing in the history", () => {
  assert.equal(claudeHistoryEntry({ ...SESSION, hook_event_name: "PreToolUse", tool_input: {} }, 1), null);
  assert.equal(claudeHistoryEntry({ ...SESSION, hook_event_name: "UserPromptSubmit", prompt: "" }, 1), null);
});
