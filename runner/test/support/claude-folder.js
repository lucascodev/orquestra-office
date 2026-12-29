import { mkdirSync, mkdtempSync, realpathSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const linesOf = (entries) => entries.map((entry) => `${typeof entry === "string" ? entry : JSON.stringify(entry)}\n`).join("");

/** A made-up ~/.claude next to a project folder, both removed when the test ends. */
export function claudeFolder(t) {
  const root = realpathSync.native(mkdtempSync(join(tmpdir(), "office-resume-")));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const claudeDir = join(root, "claude");
  const project = join(root, "loja_online");
  mkdirSync(project);

  return {
    claudeDir, project, root,
    record(id, entries, { at, folder = project } = {}) {
      const directory = join(claudeDir, "projects", folder.replace(/[^a-zA-Z0-9]/g, "-"));
      mkdirSync(directory, { recursive: true });
      const path = join(directory, `${id}.jsonl`);
      writeFileSync(path, linesOf(entries));
      if (at) utimesSync(path, new Date(at), new Date(at));
    },
    running(pid, sessionId) {
      const directory = join(claudeDir, "sessions");
      mkdirSync(directory, { recursive: true });
      writeFileSync(join(directory, `${pid}.json`), JSON.stringify({ pid, sessionId }));
    },
  };
}
