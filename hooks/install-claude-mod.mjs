import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { claudeModCommands, isMarketplaceListed } from "./lib/claude-mod-commands.mjs";

// Installs the office's Claude Code mod, which delivers the messages you write in the office into running sessions,
// mid-turn, and runs the slash commands sent from it. --remove takes it out again.
const REPO_ROOT = fileURLToPath(new URL("..", import.meta.url));
const REMOVE_FLAG = "--remove";
const CLAUDE = "claude";

const isRemoving = process.argv.includes(REMOVE_FLAG);
const listOutput = execFileSync(CLAUDE, ["plugin", "marketplace", "list", "--json"], { encoding: "utf8" });

for (const args of claudeModCommands({ repoRoot: REPO_ROOT, isRemoving, isMarketplaceKnown: isMarketplaceListed(listOutput) })) {
  console.log(`> claude ${args.join(" ")}`);
  execFileSync(CLAUDE, args, { stdio: "inherit" });
}
console.log(isRemoving ? "Office mod removed." : "Office mod installed. Sessions started from now on deliver the office's messages mid-turn.");
