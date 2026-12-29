import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { readDocs } from "../lib/read-docs.mjs";

const HOME = join(tmpdir(), "office-docs-nobody-home");
const DOC_BYTES = 200_000;
const PROJECT_BYTES = 1_500_000;

function folder(t) {
  const dir = realpathSync.native(mkdtempSync(join(tmpdir(), "office-docs-")));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

function write(root, path, content = `# ${path}\n`) {
  const file = join(root, path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, content);
}

const pathsOf = (docs) => docs.map(({ path }) => path);

test("reads the Markdown at the root and in the docs folder, and nothing else of the project", (t) => {
  const root = folder(t);
  for (const path of ["README.md", "CHANGELOG.MD", "docs/guia.md", "docs/adr/0001.mdx", "docs/figura.svg", "docs/.rascunho/x.md", "docs/node_modules/pkg/README.md", "src/notas.md", ".env", ".claude/agents/dev.md"]) write(root, path);

  const docs = readDocs({ projectRoot: root, homeDir: HOME });

  assert.deepEqual(pathsOf(docs).sort(), ["CHANGELOG.MD", "README.md", "docs/adr/0001.mdx", "docs/guia.md"]);
  assert.deepEqual(docs.find(({ path }) => path === "README.md"), { path: "README.md", text: "# README.md\n", isTruncated: false });
});

test("cuts a long document, and stops before the project gets too big", (t) => {
  const root = folder(t);
  for (let index = 0; index < 10; index += 1) write(root, `docs/${index}.md`, "a".repeat(DOC_BYTES + 5));

  const docs = readDocs({ projectRoot: root, homeDir: HOME });

  assert.ok(docs.every(({ text, isTruncated }) => text.length === DOC_BYTES && isTruncated));
  assert.equal(docs.length, Math.floor(PROJECT_BYTES / DOC_BYTES));
});

test("never follows a link out of the project", (t) => {
  const root = folder(t);
  const outside = folder(t);
  write(outside, "segredo.md");
  write(root, "docs/guia.md");
  // A junction needs no special right on Windows; elsewhere the type is ignored.
  symlinkSync(outside, join(root, "docs", "fora"), "junction");

  assert.deepEqual(pathsOf(readDocs({ projectRoot: root, homeDir: HOME })), ["docs/guia.md"]);
});

test("reads nothing from the home folder, nor from a project without documentation", (t) => {
  const root = folder(t);
  assert.deepEqual(readDocs({ projectRoot: root, homeDir: HOME }), []);
  write(root, "diario.md");
  assert.deepEqual(readDocs({ projectRoot: root, homeDir: root }), []);
});
