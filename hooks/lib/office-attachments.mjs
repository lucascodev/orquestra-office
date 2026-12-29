import { ensureOwnerOnlyDir } from "./office-secret.mjs";

// Created here, by your user, so the collector in Docker can write to it: a folder Docker creates belongs to root.
export function prepareAttachmentsDir({ officeFiles, fail }) {
  try {
    ensureOwnerOnlyDir(officeFiles.attachmentsDir);
  } catch (error) {
    fail(`Could not prepare the attachments folder ${officeFiles.attachmentsDir}: ${error.message}`);
  }
}
