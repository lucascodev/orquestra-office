import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { outputToneOf } from "../scripts/domain/terminal/output-tone.js";
import { formatShellSteps, shellCommandOf } from "../scripts/domain/terminal/shell-steps.js";
import { shellSummaryOf } from "../scripts/domain/terminal/shell-summary.js";
import { splitFrontMatter } from "../scripts/domain/terminal/front-matter.js";
import { textPreviewOf } from "../scripts/domain/terminal/text-preview.js";
import { BLOCK, TOOL_STATE } from "../scripts/domain/terminal/history-block-kinds.js";
import { historyBlocks, readCountsOf } from "../scripts/domain/terminal/history-blocks.js";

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
    assert.deepEqual([summary.headline, summary.folder, summary.otherStepCount, summary.otherPrograms, summary.scriptLineCount],
      ["grep -n a f", "x/ORQ-203", 3, ["sort", "uniq"], null]);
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
