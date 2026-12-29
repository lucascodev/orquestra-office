import { join } from "node:path";

export const OFFICE_HOME_NAME = ".orquestra-office";
export const SECRET_FILE_NAME = "secret";
export const ACTIVITY_HEADER_FILE_NAME = "activity.header";
// What you attach to a message for an agent: the collector writes it here and the agent opens it by its path.
export const ATTACHMENTS_DIR_NAME = "attachments";

export function officeFilesOf(homeDir) {
  const dir = join(homeDir, OFFICE_HOME_NAME);
  return { dir, secretFile: join(dir, SECRET_FILE_NAME), activityHeaderFile: join(dir, ACTIVITY_HEADER_FILE_NAME), attachmentsDir: join(dir, ATTACHMENTS_DIR_NAME) };
}
