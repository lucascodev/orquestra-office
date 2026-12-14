import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const FRONTMATTER = /^---\r?\n([\s\S]*?)\r?\n---/;
const FIELD = (name) => new RegExp(`^${name}:\\s*(.+)$`, "m");
const SKILL_LIMIT = 200;
const TEXT_LIMIT = 300;

const fieldOf = (frontmatter, name) => (FIELD(name).exec(frontmatter)?.[1] ?? "").trim().replace(/^["']|["']$/g, "").slice(0, TEXT_LIMIT);

/** The skills in the user's own folder, by name and description: every session the runner opens loads them too. */
export function readUserSkills(skillsDir) {
  let folders;
  try {
    folders = readdirSync(skillsDir, { withFileTypes: true }).filter((entry) => entry.isDirectory());
  } catch {
    return [];
  }
  return folders.slice(0, SKILL_LIMIT).flatMap((folder) => {
    try {
      const frontmatter = FRONTMATTER.exec(readFileSync(join(skillsDir, folder.name, "SKILL.md"), "utf8"))?.[1] ?? "";
      return [{ name: fieldOf(frontmatter, "name") || folder.name, description: fieldOf(frontmatter, "description") }];
    } catch {
      return [];
    }
  });
}
