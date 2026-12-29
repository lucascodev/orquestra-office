import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const DOCKERFILE = readFileSync(new URL("../Dockerfile", import.meta.url), "utf8");
const COMPOSE = readFileSync(new URL("../../compose.yaml", import.meta.url), "utf8");

test("the image reads the office secret from the file Compose mounts", () => {
  assert.match(DOCKERFILE, /\bOFFICE_SECRET_FILE=\/run\/secrets\/office_secret\b/);
});

test("Compose mounts the office secret from the user's ~/.orquestra-office, never from an environment value", () => {
  assert.match(COMPOSE, /secrets:\n\s+- office_secret\n/);
  assert.match(COMPOSE, /office_secret:\n\s+file: \$\{OFFICE_SECRET_FILE:-\$\{USERPROFILE:-\$\{HOME\}\}\/\.orquestra-office\/secret\}\n/);
  const environmentBlocks = [...COMPOSE.matchAll(/environment:\n((?:[ ]{6,}.*\n)*)/g)].map((match) => match[1]);
  assert.ok(environmentBlocks.length > 0);
  for (const block of environmentBlocks) assert.doesNotMatch(block, /OFFICE_SECRET/);
});

test("Compose lets the office read Claude Code's transcripts and never write to them", () => {
  assert.match(COMPOSE, /- \$\{CLAUDE_PROJECTS_HOST_DIR:-\$\{USERPROFILE:-\$\{HOME\}\}\/\.claude\/projects\}:\/claude-projects:ro\n/);
  assert.match(DOCKERFILE, /\bCLAUDE_PROJECTS_DIR=\/claude-projects\b/);
});

test("Compose gives the office a folder for attachments and tells it where that folder is on this machine", () => {
  assert.match(COMPOSE, /- \$\{OFFICE_ATTACHMENTS_HOST_DIR:-\$\{USERPROFILE:-\$\{HOME\}\}\/\.orquestra-office\/attachments\}:\/attachments\n/);
  assert.match(COMPOSE, /OFFICE_ATTACHMENTS_HOST_DIR: \$\{OFFICE_ATTACHMENTS_HOST_DIR:-/);
  assert.match(DOCKERFILE, /\bOFFICE_ATTACHMENTS_DIR=\/attachments\b/);
});

test("the image is pinned by digest, checks its own health and runs as an unprivileged user", () => {
  assert.match(DOCKERFILE, /^FROM node:\d+-alpine@sha256:[0-9a-f]{64}$/m);
  assert.match(DOCKERFILE, /^HEALTHCHECK .*\n\s+CMD .*127\.0\.0\.1:8420\/health/m);
  assert.match(DOCKERFILE, /^USER node$/m);
});

test("Compose runs the collector read only, with no capabilities, no new privileges, an init and capped logs", () => {
  for (const line of ["read_only: true", "- /tmp:size=16m", "- ALL", "- no-new-privileges:true", "init: true", 'max-size: "5m"']) {
    assert.ok(COMPOSE.includes(line), line);
  }
});
