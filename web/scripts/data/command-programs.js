// Programs that do the same job, by their intent in the command intents.
export const PROGRAM_INTENTS = {
  cat: "read", head: "read", tail: "read", less: "read", bat: "read", type: "read", "get-content": "read", gc: "read",
  grep: "search", rg: "search", ag: "search", findstr: "search", "select-string": "search",
  ls: "list", dir: "list", tree: "list", "get-childitem": "list",
  find: "find", fd: "find",
  mkdir: "makeFolders", md: "makeFolders", rm: "remove", rmdir: "remove", del: "remove", cp: "copy", copy: "copy", mv: "move", move: "move", touch: "touch",
  curl: "request", wget: "request", "invoke-webrequest": "request", echo: "print", printf: "print", "write-host": "print", wc: "count",
};

export const INTERPRETERS = { python: "Python", python3: "Python", py: "Python", node: "Node", deno: "Deno", bun: "Bun", ruby: "Ruby", bash: "bash", sh: "sh", pwsh: "PowerShell", powershell: "PowerShell" };

// Subcommands of the build tools and package managers, by their intent in the command intents.
export const SUBCOMMAND_INTENTS = {
  cargo: { build: "build", check: "check", clippy: "lint", fmt: "format", test: "test", nextest: "test", run: "run", xtask: "runScript" },
  npm: { install: "install", ci: "install", i: "install", test: "test", t: "test", run: "runScript" },
  pnpm: { install: "install", i: "install", add: "install", test: "test", run: "runScript", vitest: "test", exec: "runScript" },
  yarn: { install: "install", add: "install", test: "test", run: "runScript" },
  go: { build: "build", vet: "lint", test: "test", run: "run", fmt: "format" },
  dotnet: { build: "build", test: "test", run: "run", format: "format", restore: "install" },
  git: {
    status: "gitStatus", diff: "gitDiff", log: "gitLog", show: "gitShow", add: "gitAdd", commit: "gitCommit", push: "gitPush",
    pull: "gitPull", fetch: "gitPull", switch: "gitSwitch", checkout: "gitSwitch", branch: "gitBranch", worktree: "gitWorktree",
  },
};
