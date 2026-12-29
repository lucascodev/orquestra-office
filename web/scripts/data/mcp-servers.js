// How the office names the MCP servers agents use most; any other goes by its own id, tidied up.
export const MCP_SERVER_NAMES = {
  "claude-in-chrome": "Chrome",
  playwright: "Playwright",
  github: "GitHub",
  GitKraken: "GitKraken",
  notion: "Notion",
  atlassian: "Atlassian",
  docker: "Docker",
  obsidian: "Obsidian",
  markitdown: "MarkItDown",
};

// Prefixes some clients put before a server's own name, such as a plugin's or a claude.ai connector's.
export const MCP_SERVER_PREFIXES = [/^plugin_[^_]+_/, /^claude_ai_/, /^claude-/];
