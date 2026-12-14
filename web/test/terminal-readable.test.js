import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { GIT_KIND, gitCommitsOf, gitKindOf } from "../scripts/domain/terminal/git-command.js";
import { GROUP_KIND, historyBlocks } from "../scripts/domain/terminal/history-blocks.js";
import { mcpToolOf } from "../scripts/domain/terminal/mcp-tool.js";
import { LINE_TONE, outputLinesOf } from "../scripts/domain/terminal/output-lines.js";
import { toolSummaryText } from "../scripts/domain/terminal/tool-summary-text.js";
import { requestIntentText } from "../scripts/domain/office/request-intent-text.js";

const mcp = (toolName, extra = {}) => ({ kind: "tool", at: 1, toolName, summaryId: "mcp-action", subject: null, detail: "{}", result: "ok", toolUseId: `${toolName}-${Math.random()}`, ...extra });

describe("MCP tools", () => {
  it("go by their server's name and their action in words, any server and any tool tidied up", () => {
    assert.deepEqual(mcpToolOf("mcp__claude-in-chrome__navigate"), { serverId: "claude-in-chrome", server: "Chrome", tool: "navigate", action: "abriu a página" });
    assert.equal(mcpToolOf("mcp__plugin_aseprite_aseprite__draw").server, "Aseprite");
    assert.equal(mcpToolOf("mcp__claude_ai_Figma__get_screenshot").server, "Figma");
    assert.equal(mcpToolOf("mcp__github__create_issue").action, "create issue");
    assert.equal(mcpToolOf("Bash"), null);
    assert.equal(mcpToolOf("mcp__x"), null);
  });

  it("read as what they did, with the server only where no column names it", () => {
    const entry = mcp("mcp__playwright__browser_navigate", { subject: "http://127.0.0.1:8420/" });
    assert.equal(toolSummaryText(entry), "abriu a página: http://127.0.0.1:8420/");
    assert.equal(toolSummaryText(entry, { withServer: true }), "Playwright · abriu a página: http://127.0.0.1:8420/");
    assert.equal(toolSummaryText({ toolName: "mcp__playwright__browser_take_screenshot", summaryId: null }), "tirou print");
    assert.equal(requestIntentText({ kind: "permission", toolName: "mcp__claude-in-chrome__computer", summaryId: "mcp-action", subject: "Opens the menu" }), "quer usar o Chrome (agiu na página): Opens the menu");
  });

  it("group by server when called in a row, a failed one staying on its own", () => {
    const blocks = historyBlocks([
      mcp("mcp__claude-in-chrome__navigate"), mcp("mcp__claude-in-chrome__computer"), mcp("mcp__playwright__browser_resize"),
      mcp("mcp__claude-in-chrome__find"), mcp("mcp__claude-in-chrome__computer", { result: "failed" }),
    ]);
    assert.deepEqual(blocks.map((block) => block.groupKind ?? block.entry.toolName), [GROUP_KIND.MCP, "mcp__playwright__browser_resize", "mcp__claude-in-chrome__find", "mcp__claude-in-chrome__computer"]);
  });
});

describe("git commands", () => {
  it("are known by the step whose output the command ends with", () => {
    assert.equal(gitKindOf("git diff collector/src | head -150; head -30 a.js"), GIT_KIND.DIFF);
    assert.equal(gitKindOf("git status --short"), GIT_KIND.STATUS);
    assert.equal(gitKindOf("git -C ../x log -p -3"), GIT_KIND.DIFF);
    assert.equal(gitKindOf("npm test"), null);
  });

  it("show each commit by its message and the hash it made, and the files it took", () => {
    const command = `git add web/a.js web/b.js && git commit -q -m "feat(web): \\"card\\" novo" && git add -A && git commit -m 'fix: x' -m 'corpo' && git log --oneline -2`;
    const { commits, files } = gitCommitsOf(command, '3350b6f feat(web): "card" novo\n[main 11127a5] fix: x');
    assert.deepEqual(commits, [{ title: 'feat(web): "card" novo', hasBody: false, hash: "3350b6f" }, { title: "fix: x", hasBody: true, hash: "11127a5" }]);
    assert.deepEqual(files, ["web/a.js", "web/b.js"]);
  });
});

describe("command output", () => {
  it("colors a diff and a status as git does, and marks the lines the collector left out", () => {
    const diff = outputLinesOf({ detail: "git diff", output: "diff --git a/x b/x\n@@ -1 +1 @@\n-old\n+new\n same", outputGap: { afterLine: 2, skippedLines: 40 } });
    assert.deepEqual(diff.map((line) => line.gap ?? line.tone), [LINE_TONE.META, LINE_TONE.HUNK, 40, LINE_TONE.DEL, LINE_TONE.ADD, null]);
    const status = outputLinesOf({ detail: "git status --short", output: " M a.js\n?? b.js\nD  c.js" });
    assert.deepEqual(status.map((line) => line.tone), [LINE_TONE.CHANGED, LINE_TONE.ADD, LINE_TONE.DEL]);
  });

});
