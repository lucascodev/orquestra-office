import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { readToolbox } from "../lib/read-toolbox.mjs";

const BODY = "Never read: the instructions of the agent.";

function folder(t, prefix) {
  const dir = realpathSync.native(mkdtempSync(join(tmpdir(), prefix)));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

function write(root, path, content) {
  const file = join(root, path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, content);
}

const markdown = (fields) => `---\n${fields}\n---\n\n${BODY}\n`;
const named = (items) => Object.fromEntries(items.map((item) => [item.name, item]));

test("lists the project's agents and skills by name and description, from every place a tool keeps them", (t) => {
  const project = folder(t, "office-toolbox-project-");
  const home = folder(t, "office-toolbox-home-");
  write(project, ".claude/agents/reviewer.md", markdown("name: code-reviewer\ndescription: Reviews the diff against the spec.\ntools: Read"));
  write(project, ".claude/agents/notes.txt", "not an agent");
  write(project, ".claude/skills/deploy/SKILL.md", markdown("name: deploy\ndescription: \"Ships the build.\""));
  write(project, ".agents/skills/lint/SKILL.md", markdown("description: Runs the linters."));
  write(project, ".codex/agents/debugger.toml", `name = "debugger"\ndescription = "Finds the cause of a defect."\ndeveloper_instructions = """${BODY}"""\n`);

  const { project: items, shared } = readToolbox({ projectRoot: project, homeDir: home });

  assert.deepEqual(shared, []);
  assert.deepEqual(named(items), {
    "code-reviewer": { kind: "agent", name: "code-reviewer", description: "Reviews the diff against the spec.", origin: "project", from: ".claude/agents" },
    deploy: { kind: "skill", name: "deploy", description: "Ships the build.", origin: "project", from: ".claude/skills" },
    lint: { kind: "skill", name: "lint", description: "Runs the linters.", origin: "project", from: ".agents/skills" },
    debugger: { kind: "agent", name: "debugger", description: "Finds the cause of a defect.", origin: "project", from: ".codex/agents" },
  });
  assert.ok(!JSON.stringify(items).includes("Never read"));
});

test("reads the user's agents one folder down, and a description that goes on over several lines", (t) => {
  const project = folder(t, "office-toolbox-project-");
  const home = folder(t, "office-toolbox-home-");
  write(home, ".claude/agents/software/dev-backend.md", markdown("name: dev-backend\ndescription: >-\n  Builds the business rule,\n  with tests.\nmodel: inherit"));
  write(home, ".claude/agents/software/deep/too-deep.md", markdown("name: too-deep"));
  write(home, ".claude/skills/empty-folder/notes.md", "no skill file here");
  write(home, ".claude/skills/plain/SKILL.md", "No frontmatter at all.");

  const { project: items, shared } = readToolbox({ projectRoot: project, homeDir: home });

  assert.deepEqual(items, []);
  assert.deepEqual(named(shared), {
    "dev-backend": { kind: "agent", name: "dev-backend", description: "Builds the business rule, with tests.", origin: "user", from: ".claude/agents" },
    plain: { kind: "skill", name: "plain", description: "", origin: "user", from: ".claude/skills" },
  });
});

test("lists what the installed plugins bring, under the plugin's name, leaving out the ones turned off", (t) => {
  const project = folder(t, "office-toolbox-project-");
  const home = folder(t, "office-toolbox-home-");
  const on = join(home, "plugin-on");
  const off = join(home, "plugin-off");
  write(on, "agents/sketcher.md", markdown("name: sketcher\ndescription: Draws the first pass."));
  write(on, "skills/palette/SKILL.md", markdown("name: palette\ndescription: Picks the colours."));
  write(off, "skills/hidden/SKILL.md", markdown("name: hidden"));
  write(home, ".claude/plugins/installed_plugins.json", JSON.stringify({ version: 2, plugins: { "drawing@example": [{ installPath: on }], "muted@example": [{ installPath: off }], "broken@example": "not a list" } }));
  write(home, ".claude/settings.json", JSON.stringify({ enabledPlugins: { "drawing@example": true, "muted@example": false } }));

  const { shared } = readToolbox({ projectRoot: project, homeDir: home });

  assert.deepEqual(named(shared), {
    sketcher: { kind: "agent", name: "sketcher", description: "Draws the first pass.", origin: "plugin", from: "drawing" },
    palette: { kind: "skill", name: "palette", description: "Picks the colours.", origin: "plugin", from: "drawing" },
  });
});

test("a session opened in the home folder lists the user's items once, as the user's", (t) => {
  const home = folder(t, "office-toolbox-home-");
  write(home, ".claude/skills/deploy/SKILL.md", markdown("name: deploy"));

  const { project, shared } = readToolbox({ projectRoot: home, homeDir: home });

  assert.deepEqual(project, []);
  assert.deepEqual(shared.map((item) => [item.name, item.origin]), [["deploy", "user"]]);
});

test("cuts a long description and never reads past the head of the file", (t) => {
  const project = folder(t, "office-toolbox-project-");
  const home = folder(t, "office-toolbox-home-");
  write(project, ".claude/skills/long/SKILL.md", markdown(`name: long\ndescription: ${"word ".repeat(300)}`));
  write(project, ".claude/skills/late/SKILL.md", `${"\n".repeat(5000)}${markdown("name: named-too-late")}`);

  const items = named(readToolbox({ projectRoot: project, homeDir: home }).project);

  assert.equal(items.long.description.length, 1_200);
  assert.equal(items.late.description, "");
  assert.ok(!Object.hasOwn(items, "named-too-late"));
});
