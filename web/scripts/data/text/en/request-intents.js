const USE_TOOL = { withSubject: "wants to use {subject}", withoutSubject: "wants to use a tool" };

export const QUESTION_INTENT = "has a question";
export const TOOL_INTENT = USE_TOOL;

export const REQUEST_INTENTS = {
  "run-command": "wants to run a command",
  "write-file": { withSubject: "wants to write {subject}", withoutSubject: "wants to write a file" },
  "edit-file": { withSubject: "wants to edit {subject}", withoutSubject: "wants to edit a file" },
  "read-file": { withSubject: "wants to read {subject}", withoutSubject: "wants to read a file" },
  "search-code": { withSubject: "wants to search the code for “{subject}”", withoutSubject: "wants to search the code" },
  "find-files": { withSubject: "wants to find files {subject}", withoutSubject: "wants to find files" },
  "open-page": "wants to open a page",
  "search-web": "wants to search the web",
  delegate: { withSubject: "wants to delegate to {subject}", withoutSubject: "wants to delegate a task" },
  "send-message": { withSubject: "wants to send a message: {subject}", withoutSubject: "wants to send a message" },
  "use-tool": USE_TOOL,
  "ask-question": QUESTION_INTENT,
  "present-plan": "wants you to approve the plan",
  "mcp-action": { withSubject: "wants to use a tool: {subject}", withoutSubject: "wants to use a tool" },
  "load-tools": "wants to load tools",
  "stop-task": "wants to stop a task",
  "read-task-output": "wants to read a task's output",
};
