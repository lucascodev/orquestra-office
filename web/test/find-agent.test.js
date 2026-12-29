import assert from "node:assert/strict";
import { test } from "node:test";
import { findAgent } from "../scripts/domain/office/find-agent.js";

const PROJECTS = { a: { key: "a", agents: { "claude:1": { key: "claude:1" } } }, b: { key: "b", agents: { "claude:2": { key: "claude:2" } } } };

test("finds the agent together with the project it is in", () => {
  assert.deepEqual(findAgent(PROJECTS, "claude:2"), { agent: PROJECTS.b.agents["claude:2"], project: PROJECTS.b });
});

test("nobody has an unknown key, nor the name of something every object has", () => {
  assert.equal(findAgent(PROJECTS, "claude:3"), null);
  assert.equal(findAgent(PROJECTS, "toString"), null);
});
