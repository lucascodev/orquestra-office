import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { demoChangesOf, demoChangeSummaries } from "../scripts/infra/demo/demo-changes.js";
import { demoState } from "../scripts/infra/demo/demo-world.js";

const NOW = Date.UTC(2026, 11, 28, 15);

describe("changes of the example office", () => {
  it("tells of agents that are there, with counts that match their lines and conflicts both sides know", () => {
    const summaries = demoChangeSummaries(demoState().projects, NOW);
    assert.ok(Object.keys(summaries).length >= 4);
    for (const [agentKey, summary] of Object.entries(summaries)) {
      const files = demoChangesOf(agentKey, NOW);
      assert.equal(summary.files, files.length);
      for (const { path, withAgentKeys } of summary.conflicts) {
        assert.ok(files.some((file) => file.path === path));
        for (const other of withAgentKeys) assert.ok(summaries[other].conflicts.some((conflict) => conflict.path === path && conflict.withAgentKeys.includes(agentKey)));
      }
    }
    assert.deepEqual(demoChangeSummaries({}, NOW), {});
    assert.deepEqual(demoChangesOf("claude:nobody", NOW), []);
  });
});
