const documents = (count) => `${count.toLocaleString("en-US")} ${count === 1 ? "document" : "documents"}`;

export const LIBRARY_TEXT = {
  projectOption: (name, count) => `${name} (${count})`,
  rootFolder: "Project root",
  summary: documents,
  foundSummary: (found, total) => `${found.toLocaleString("en-US")} of ${documents(total)}`,
  updated: (when) => `read ${when}`,
  noProject: "No project",
  nothingYet: "No documents yet. They arrive when the next Claude Code session starts in a project.",
  noDocs: "This project has no Markdown files in its root or in the docs folder.",
  nothingFound: "No document with these words.",
  outline: "On this page",
  backToList: "Back to the list",
  backTo: (title) => `Back to ${title}`,
  loading: "Loading…",
  truncated: "The document is long and was cut here. The rest is in the file.",
  outdatedCollector: "The running collector is older than this screen. Rebuild it with docker compose up -d --build and open a new Claude Code session.",
  failed: "Could not read the documentation.",
  docFailed: "Could not open this document. It may have left the project.",
};
