export const DEMO_REPLY = [
  "The test used the path of the URL directly, which on Windows starts with **an extra slash**.",
  "",
  "- replaced it with `fileURLToPath` in both tests",
  "- all **27 tests** pass on Windows and on Linux",
  "",
  "```js",
  "const webDir = fileURLToPath(new URL(\"../../web\", import.meta.url));",
  "```",
].join("\n");

export const DEMO_PARTIAL = "The test used the path of the URL directly, which on Windows starts with **an extra slash**. I will replace it with `fileURLToPath`";

export const DEMO_NOTES = [
  "---",
  "status: draft",
  "created: \"2026-12-13\"",
  "---",
  "",
  "# Collector tests on Windows",
  "",
  "The path of the URL started with **an extra slash** (`/C:/...`), and the server did not find the page.",
  "",
  "## What changed",
  "",
  "| File | Change |",
  "|---|---|",
  "| `server.test.js` | uses `fileURLToPath` |",
  "| `test/paths.js` | new helper, `pathOf` |",
  "",
  "## To do",
  "",
  "- [x] run on Windows",
  "- [ ] run on Linux in the CI",
].join("\n");

export const DEMO_LOG = [
  "a41c2e9 fix(collector): page path on Windows",
  "9be03d1 test(collector): server starts on a free port",
  "77f1a20 feat(web): preview of the written documents",
  "5d0c8e4 feat(web): commands by step",
  "3a9e612 refactor(collector): record read in parts",
  "e21b7c0 docs: how to run the tests on Windows",
  "c0d4f15 fix(web): copies the command without the prompt",
  "b88e3a2 feat(runner): model change in the session",
  "0f6a9d7 chore: updates the dependencies",
  "6e2c1b4 feat(web): thumbnails of the sent images",
  "41d7e8a fix(collector): secrets masked in the output",
  "2c95f03 test(web): architecture of the layers",
].join("\n");

export const DEMO_TERMINAL = {
  request: "Make the collector tests pass on Windows.",
  webSearch: "node fileURLToPath windows path with extra slash",
  runTests: "Run the tests",
  notesPath: "docs/windows-notes.md",
  chainedCommand: "cd C:/projects/store/collector && npm test 2>&1 | tail -4; git status --short | grep -v '^??'",
  seeBranch: "See what changed in the branch",
  askReview: "Ask for a review of the new helper",
  review: "Review `test/paths.js` and say whether `pathOf` covers paths with spaces.",
  report: "## Review of `pathOf`\n\nThe **helper covers** paths with spaces and accents; only a test for `file:///` with a host is missing.\n\n- `pathOf(\"../../web\")` gives the right path on Windows\n- no test broke",
};
