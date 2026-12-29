// How much of each part of a tool shows before "more lines" opens the rest.
// The output keeps its end in sight, where a command says how it went.
export const LINE_PREVIEWS = {
  command: { head: 6 },
  script: { head: 6 },
  output: { head: 2, tail: 5 },
  // What went wrong takes more lines to tell, and tells it near the end.
  failedOutput: { head: 2, tail: 14 },
  // What a file has inside reads from its top: its last lines alone say nothing.
  fileOutput: { head: 8 },
  // A diff reads from its top, where the files and the first changes are.
  diffOutput: { head: 14, tail: 2 },
  code: { head: 8 },
  diff: { head: 12 },
  // A document past this many lines of source opens closed by its top.
  document: { head: 16 },
};

// Tools shown open, as a card with what they ran or changed; the others open on a click.
export const CARD_TOOL_KINDS = new Set(["shell", "edit", "write", "approval"]);
// Tools that change a file, whose card counts the lines added and removed.
export const FILE_CHANGE_KINDS = new Set(["edit", "write"]);
// Tools whose subject is a file, named by the file and then its folder.
export const FILE_TOOL_NAMES = new Set(["Read", "NotebookRead", "Edit", "MultiEdit", "Write", "NotebookEdit"]);
