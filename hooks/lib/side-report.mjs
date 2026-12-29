import { homedir } from "node:os";
import { parseArgs } from "node:util";
import { activityAuthorizationOf } from "./activity-authorization.mjs";
import { officeUrlFromArguments } from "./office-url.mjs";

const PROJECT_ROOT_OPTION = "project-root";
const REPORT_TIMEOUT_MS = 3_000;

// For the scripts the session-start hook leaves on their own: nobody waits for them or reads what they print, and the office
// being down only means its list is not refreshed this time.
export async function reportOnTheSide(path, readReport) {
  const args = process.argv.slice(2);
  const officeUrl = officeUrlFromArguments(args);
  const homeDir = homedir();
  const authorization = officeUrl === null ? null : activityAuthorizationOf(homeDir);
  const { values } = parseArgs({ args, options: { [PROJECT_ROOT_OPTION]: { type: "string" } }, strict: false });
  const projectRoot = values[PROJECT_ROOT_OPTION];
  if (authorization === null || typeof projectRoot !== "string" || !projectRoot) return;
  try {
    const report = readReport({ projectRoot, homeDir });
    await fetch(`${officeUrl}${path}`, {
      method: "POST", headers: { "Content-Type": "application/json", Authorization: authorization }, body: JSON.stringify({ projectRoot, ...report }), signal: AbortSignal.timeout(REPORT_TIMEOUT_MS),
    });
  } catch {
    process.exitCode = 0;
  }
}
