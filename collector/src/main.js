import { homedir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { createOffice } from "./composition.js";

const DEFAULT_PORT = 8420;
const DEFAULT_HOST = "127.0.0.1";
const DEFAULT_HOLD_SECONDS = 120;
const MS_PER_SECOND = 1_000;
const DEFAULT_WEB_DIR = fileURLToPath(new URL("../../web", import.meta.url));
const DEFAULT_DATA_DIR = fileURLToPath(new URL("../data", import.meta.url));
const DEFAULT_SECRET_FILE = join(homedir(), ".orquestra-office", "secret");
const DEFAULT_TRANSCRIPTS_DIR = join(homedir(), ".claude", "projects");
const DEFAULT_ATTACHMENTS_DIR = join(homedir(), ".orquestra-office", "attachments");
const attachmentsDir = process.env.OFFICE_ATTACHMENTS_DIR || DEFAULT_ATTACHMENTS_DIR;

const port = Number(process.env.PORT ?? DEFAULT_PORT);
const host = process.env.OFFICE_HOST || DEFAULT_HOST;
const holdSeconds = Number(process.env.OFFICE_HOLD_SECONDS) || DEFAULT_HOLD_SECONDS;
const secretFile = process.env.OFFICE_SECRET_FILE || DEFAULT_SECRET_FILE;
const allowedHosts = (process.env.OFFICE_ALLOWED_HOSTS ?? "").split(",").map((name) => name.trim()).filter(Boolean);

const office = createOffice({
  webDir: process.env.WEB_DIR || DEFAULT_WEB_DIR,
  dataDir: process.env.DATA_DIR || DEFAULT_DATA_DIR,
  holdMs: holdSeconds * MS_PER_SECOND,
  allowedHosts,
  // Set only where the port is published on both 127.0.0.1 and ::1, since browsers may take a *.localhost name to either.
  localName: process.env.OFFICE_LOCAL_NAME || null,
  secretFile,
  transcriptsDir: process.env.CLAUDE_PROJECTS_DIR || DEFAULT_TRANSCRIPTS_DIR,
  attachmentsDir,
  // In Docker the folder has one path inside the container and another on your machine, which is the one the agent opens.
  attachmentsHostDir: process.env.OFFICE_ATTACHMENTS_HOST_DIR || attachmentsDir,
});

if (office.isSecretMissing()) {
  console.error(`office secret not found or invalid at ${secretFile}: run node hooks/install-claude-hooks.mjs first. Hooks and decisions stay off until then.`);
}

office.server.listen(port, host, () => {
  console.log(`office collector listening on ${host}:${port}`);
});
office.startSweep();

function shutdown() {
  office.stop();
  office.server.close(() => process.exit(0));
}
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
