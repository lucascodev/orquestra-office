export const WORK_TABS_LABEL = "Sheet sections";

export const WORK_TAB_NAMES = { now: "Now", todos: "Tasks", plan: "Plan", tests: "Tests", changes: "Changes" };

export const WORK_TAB_HINTS = {
  progress: "{done} of {total} done",
  files: { one: "1 file", other: "{count} files" },
  alerts: { tests: "the last run failed", changes: "another session changed the same file" },
};

export const CHECKLIST_TEXT = {
  empty: "The agent has not made a task list in this session yet.",
  emptyForSubagent: "Claude Code subagents do not get the task list tool, so no list arrives here. The coordinator's request opens the terminal, in the Now tab.",
  done: "{done} of {total} done",
  updated: "updated {ago}",
  note: "The list is the agent's own and changes when the agent updates it.",
  step: "task {position} of {total}",
};

export const CHECKLIST_STATUS = { completed: "done", in_progress: "in progress", pending: "to do" };

export const PLAN_TEXT = {
  empty: "No plan in this session. It shows up here when the agent plans before doing the work.",
  version: "version {version}",
  label: "Plan, version {version}",
};

export const PLAN_LOADING = {
  loading: "Fetching the plan…",
  failed: "Could not fetch the plan. It is fetched again on the next update.",
  missing: "The collector no longer has the text of this plan.",
};

export const PLAN_STATES = {
  proposed: { withSubject: "Waiting for your approval since {subject}", withoutSubject: "Waiting for your approval" },
  approved: { withSubject: "Approved at {subject}", withoutSubject: "Approved" },
  revised: { withSubject: "New version, waiting for your approval since {subject}", withoutSubject: "New version, waiting for your approval" },
};

export const TESTS_TEXT = {
  empty: "No test run in this session yet.",
  running: "Running now",
  runningLabel: "Tests running now",
  lastRunLabel: "Last run",
  runsToday: { one: "Today · 1 run", other: "Today · {count} runs" },
  files: "Test files of this session · {count}",
  note: "Works for any framework: jest, vitest, pytest, go, cargo, dotnet, maven, rspec, phpunit and others. When the summary is not a known one, it only shows whether the run ended well or with an error.",
};

export const TEST_VERDICTS = {
  failed: { one: "1 failed", other: "{count} failed", unknown: "Ended with an error" },
  passed: { one: "1 passed", other: "{count} passed", unknown: "Ended well" },
};

export const TEST_COUNTS = { passed: "passed", failed: "failed", skipped: "skipped" };

export const TEST_RUN_WITHOUT_COUNTS = { failed: "error", passed: "ok" };

export const TEST_RUN_FALLBACK_LABEL = "tests";

export const TEST_FILE_ACTIONS = { read: "read", created: "created", edited: "edited" };

export const TEST_FILE_RESULTS = { passing: "passed in the last run", unknown: "no result from the last run" };
