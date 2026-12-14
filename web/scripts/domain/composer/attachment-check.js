import { ATTACHMENT_BYTES_LIMIT, ATTACHMENT_EXTENSIONS, ATTACHMENTS_PER_MESSAGE, IMAGE_EXTENSIONS } from "../../data/attachment-types.js";

export const ATTACHMENT_PROBLEM = Object.freeze({ TYPE: "type", SIZE: "size", COUNT: "count" });

const extensionOf = (name) => (String(name).includes(".") ? String(name).split(".").pop().toLowerCase() : "");

export const isImageName = (name) => IMAGE_EXTENSIONS.includes(extensionOf(name));

// Checked before the upload, so a file the collector would refuse never leaves the page.
export function attachmentProblemOf({ name, size }, attachedCount) {
  if (attachedCount >= ATTACHMENTS_PER_MESSAGE) return ATTACHMENT_PROBLEM.COUNT;
  if (!ATTACHMENT_EXTENSIONS.includes(extensionOf(name))) return ATTACHMENT_PROBLEM.TYPE;
  return size > ATTACHMENT_BYTES_LIMIT ? ATTACHMENT_PROBLEM.SIZE : null;
}
