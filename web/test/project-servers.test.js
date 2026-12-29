import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { layoutHeadquarters } from "../scripts/domain/headquarters/headquarters-layout.js";
import { memoryUnits, projectServers, RACK_UNITS } from "../scripts/domain/headquarters/project-servers.js";

const NOTES_PER_PROJECT = 300;
const layout = layoutHeadquarters({});
const project = (name, order, agents = {}) => ({ key: `c:/demo/${name}`, name, template: "cafe", createdAt: order, updatedAt: order, agents });
const byKey = (projects) => Object.fromEntries(projects.map((item) => [item.key, item]));
const namesOf = (servers) => servers.filter(({ projectKey }) => projectKey).map(({ projectName }) => projectName);

describe("a server for each project", () => {
  it("gives a rack to every project the office remembers, even with nobody in it, in the order they arrived", () => {
    const servers = projectServers(layout, byKey([project("jogo", 2), project("loja", 1, { a: {} })]), { "c:/demo/loja": 5 });
    assert.deepEqual(namesOf(servers), ["loja", "jogo"]);
    assert.deepEqual(servers.slice(0, 2).map(({ noteCount, units }) => [noteCount, units]), [[5, 3], [0, 0]]);
  });

  it("leaves the other racks free", () => {
    const servers = projectServers(layout, byKey([project("loja", 1)]));
    assert.equal(servers.length, layout.decor.filter(({ kind }) => kind === "serverRack").length);
    assert.ok(servers.slice(1).every(({ projectKey }) => projectKey === null));
  });

  it("keeps the projects in use and then the most recent when there are more projects than racks", () => {
    const many = Array.from({ length: 14 }, (_, index) => project(`p${index}`, index, index === 0 ? { a: {} } : {}));
    assert.deepEqual(namesOf(projectServers(layout, byKey(many))), ["p0", "p6", "p7", "p8", "p9", "p10", "p11", "p12", "p13"]);
  });
});

describe("memory in use on a server", () => {
  it("shows the first note and only fills the rack near the most a project can hold", () => {
    assert.deepEqual([0, 1, 2, 4, 100].map(memoryUnits), [0, 1, 2, 3, 7]);
    assert.equal(memoryUnits(NOTES_PER_PROJECT), RACK_UNITS);
  });
});
