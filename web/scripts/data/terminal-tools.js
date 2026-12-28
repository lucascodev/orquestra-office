export const TOOL_KINDS = {
  Bash: "shell", PowerShell: "shell",
  Read: "read", Glob: "read", Grep: "read", LS: "read", NotebookRead: "read",
  Edit: "edit", MultiEdit: "edit", Write: "write", NotebookEdit: "write",
  WebFetch: "web", WebSearch: "web",
  Agent: "delegate", Task: "delegate", SendMessage: "message",
  TodoWrite: "plan", TaskCreate: "plan", TaskUpdate: "plan",
  AskUserQuestion: "ask", ExitPlanMode: "approval",
  // Claude Code's own bookkeeping, shown quieter than the work: loading tools, stopping and reading background tasks.
  ToolSearch: "internal", TaskStop: "internal", KillShell: "internal", KillBash: "internal", TaskOutput: "internal", BashOutput: "internal",
};

export const CODE_LANGUAGES = {
  js: "javascript", mjs: "javascript", cjs: "javascript", jsx: "javascript", ts: "typescript", tsx: "typescript",
  json: "json", py: "python", go: "go", cs: "csharp", java: "java", kt: "kotlin", swift: "swift", rs: "rust",
  rb: "ruby", php: "php", css: "css", scss: "scss", html: "xml", xml: "xml", svg: "xml", vue: "xml",
  md: "markdown", yml: "yaml", yaml: "yaml", toml: "ini", ini: "ini", sh: "bash", sql: "sql", lua: "lua",
  c: "c", h: "c", cpp: "cpp", graphql: "graphql", dockerfile: "dockerfile",
};

// The language of a script handed to its interpreter inside the command.
export const INTERPRETER_LANGUAGES = {
  python: "python", python3: "python", py: "python", node: "javascript", deno: "typescript", bun: "typescript", ruby: "ruby", bash: "bash", sh: "bash",
};
