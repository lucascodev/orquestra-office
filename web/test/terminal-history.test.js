import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { commandHeadline } from "../scripts/domain/terminal/command-headline.js";
import { splitFrontMatter } from "../scripts/domain/terminal/front-matter.js";
import { BLOCK, TOOL_STATE } from "../scripts/domain/terminal/history-block-kinds.js";
import { historyBlocks, readCountsOf } from "../scripts/domain/terminal/history-blocks.js";

const tool = (toolName, extra = {}) => ({ kind: "tool", toolName, at: 1, detail: "", ...extra });
const shapeOf = (blocks) => blocks.map((block) => (block.type === BLOCK.GROUP ? `group(${block.items.length})` : block.entry.kind));

describe("the headline of a command", () => {
  it("skips the moves to the working folder that open it", () => {
    assert.equal(commandHeadline("cd C:/projects/app; cd \"sub dir\" && npm test -- --watch=false"), "npm test -- --watch=false");
  });

  it("is the first line that runs, with its spaces collapsed", () => {
    assert.equal(commandHeadline("\n  git   status\ngit diff"), "git status");
  });

  it("is cut when long and empty when there is no command", () => {
    assert.equal(commandHeadline(`echo ${"x".repeat(300)}`).length, 141);
    assert.equal(commandHeadline(undefined), "");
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
