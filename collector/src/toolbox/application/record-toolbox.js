import { projectKeyOf } from "../../office/domain/project-key.js";

const isReport = (toolbox) => typeof toolbox === "object" && toolbox !== null;

// Keyed by the repository's main folder, like the island. Closing a room forgets its list too.
export function createRecordToolbox({ book, isOpenRoom, now = Date.now }) {
  return function recordToolbox({ projectRoot, toolbox }) {
    if (typeof projectRoot !== "string" || !projectRoot.trim() || !isReport(toolbox)) return;
    book.record({ projectKey: projectKeyOf(projectRoot.trim()), project: toolbox.project, shared: toolbox.shared, at: now() });
    book.forgetUnless(isOpenRoom);
  };
}
