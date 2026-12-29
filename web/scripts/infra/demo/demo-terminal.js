import { agentActionText } from "../../domain/office/agent-action-text.js";
import { DEMO_LOG, DEMO_NOTES, DEMO_PARTIAL, DEMO_REPLY, DEMO_TERMINAL } from "./text/terminal.js";

const MIN = 60_000;

const DEMO_DIFF = [
  "- const webDir = new URL(\"../../web\", import.meta.url).pathname;",
  "- const server = createServer({ webDir });",
  "+ const webDir = fileURLToPath(new URL(\"../../web\", import.meta.url));",
  "+ const server = createServer({ webDir, port: 0 });",
].join("\n");

const DEMO_HELPER = "import { fileURLToPath } from \"node:url\";\n\nexport const pathOf = (relative) => fileURLToPath(new URL(relative, import.meta.url));";

export function demoTerminal(target) {
  return { entries: demoHistory(target).slice(0, 5), partial: DEMO_PARTIAL };
}

const DEMO_FAILURE = "✖ serves the office page (12.4ms)\n  Error: ENOENT: no such file or directory, open 'C:\\C:\\projects\\web\\index.html'\nℹ tests 27\nℹ pass 26\nℹ fail 1";
const DEMO_PASSED = "ℹ tests 27\nℹ suites 4\nℹ pass 27\nℹ fail 0";

const demoSearch = (at) => [
  { at: at - MIN, kind: "tool", toolName: "WebSearch", summaryId: "search-web", subject: null, detail: DEMO_TERMINAL.webSearch, toolUseId: "demo-11", result: "ok" },
];

export function demoHistory(target) {
  const at = target.updatedAt;
  return [
    { at: at - 9 * MIN, kind: "prompt", text: DEMO_TERMINAL.request, detail: "" },
    { at: at - 8 * MIN, kind: "tool", toolName: "Read", summaryId: "read-file", subject: "collector/test/server.test.js", detail: "", toolUseId: "demo-1", result: "ok" },
    { at: at - 8 * MIN, kind: "tool", toolName: "Grep", summaryId: "search-code", subject: "import.meta.url", detail: "collector", toolUseId: "demo-2", result: "ok" },
    { at: at - 8 * MIN, kind: "tool", toolName: "Glob", summaryId: "find-files", subject: "**/*.test.js", detail: "", toolUseId: "demo-3", result: "ok" },
    { at: at - 7 * MIN, kind: "tool", toolName: "Bash", summaryId: "run-command", subject: DEMO_TERMINAL.runTests, detail: "cd collector && npm test -- --test-reporter=spec", toolUseId: "demo-4", result: "failed", exitCode: 1, output: DEMO_FAILURE },
    { at: at - 4 * MIN, kind: "tool", toolName: "Edit", summaryId: "edit-file", subject: "collector/test/server.test.js", detail: DEMO_DIFF, toolUseId: "demo-5", result: "ok" },
    { at: at - 3 * MIN, kind: "tool", toolName: "Write", summaryId: "write-file", subject: "collector/test/paths.js", detail: DEMO_HELPER, toolUseId: "demo-6", result: "ok" },
    { at: at - 3 * MIN, kind: "tool", toolName: "Write", summaryId: "write-file", subject: DEMO_TERMINAL.notesPath, detail: DEMO_NOTES, toolUseId: "demo-8", result: "ok" },
    { at: at - 3 * MIN, kind: "tool", toolName: "Bash", summaryId: "run-command", subject: null, detail: DEMO_TERMINAL.chainedCommand, toolUseId: "demo-7", result: "ok", exitCode: 0, output: DEMO_PASSED },
    { at: at - 3 * MIN, kind: "tool", toolName: "Bash", summaryId: "run-command", subject: DEMO_TERMINAL.seeBranch, detail: "git log --oneline -12", toolUseId: "demo-10", result: "ok", exitCode: 0, output: DEMO_LOG },
    { at: at - 3 * MIN, kind: "tool", toolName: "SendMessage", summaryId: "send-message", subject: DEMO_TERMINAL.askReview, detail: DEMO_TERMINAL.review, toolUseId: "demo-9", result: "ok" },
    { at: at - 2 * MIN, kind: "report", text: DEMO_TERMINAL.report, detail: "" },
    { at: at - 2 * MIN, kind: "reply", text: DEMO_REPLY, detail: "" },
    ...(target.activity === "web" ? demoSearch(at) : []),
    { at, kind: "note", text: agentActionText(target), detail: "" },
  ];
}
