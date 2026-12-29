import { ATTACHMENT_BYTES_LIMIT } from "../domain/attachment-rules.js";
import { attachmentKindOf, safeAttachmentNameOf } from "../domain/attachment-name.js";

export const ATTACHMENT_OUTCOME = Object.freeze({ SAVED: "saved", UNSUPPORTED: "unsupported", TOO_LARGE: "too-large", INVALID: "invalid", UNAVAILABLE: "unavailable" });

const BASE64 = /^[A-Za-z0-9+/]*={0,2}$/;
const PATH_SEPARATOR = "/";

const decodedSizeOf = (data) => Math.floor((data.length * 3) / 4) - (data.endsWith("==") ? 2 : data.endsWith("=") ? 1 : 0);

/**
 * Saves a file sent from the page where the agent can open it, and answers with the path the agent will read. hostDir is
 * that folder as your machine sees it, which is not the collector's path when it runs in Docker.
 */
export function createSaveAttachment({ folder, hostDir }) {
  return function saveAttachment({ name, data }) {
    if (!folder || !hostDir) return { outcome: ATTACHMENT_OUTCOME.UNAVAILABLE };
    if (typeof data !== "string" || !BASE64.test(data)) return { outcome: ATTACHMENT_OUTCOME.INVALID };
    const safeName = safeAttachmentNameOf(name);
    const kind = attachmentKindOf(safeName);
    if (!kind) return { outcome: ATTACHMENT_OUTCOME.UNSUPPORTED };
    if (decodedSizeOf(data) > ATTACHMENT_BYTES_LIMIT) return { outcome: ATTACHMENT_OUTCOME.TOO_LARGE };
    const fileName = folder.save(safeName, data);
    const path = `${hostDir.replace(/\\/g, PATH_SEPARATOR).replace(/\/+$/, "")}${PATH_SEPARATOR}${fileName}`;
    return { outcome: ATTACHMENT_OUTCOME.SAVED, attachment: { name: safeName, kind, path } };
  };
}
