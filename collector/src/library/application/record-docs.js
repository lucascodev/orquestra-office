import { projectKeyOf } from "../../office/domain/project-key.js";

// Keyed by the repository's main folder, like the island. Closing a room forgets its documentation too.
export function createRecordDocs({ book, isOpenRoom, now = Date.now }) {
  return function recordDocs({ projectRoot, docs }) {
    if (typeof projectRoot !== "string" || !projectRoot.trim() || !Array.isArray(docs)) return;
    book.record({ projectKey: projectKeyOf(projectRoot.trim()), docs, at: now() });
    book.forgetUnless(isOpenRoom);
  };
}
