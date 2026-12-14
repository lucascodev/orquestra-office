import { projectKeyOf } from "../../office/domain/project-key.js";

// The memory belongs to the same project as the island: the repository's main folder, so a worktree shares its memory.
// No folder means no project, rather than the island the office keeps for sessions without one.
export const memoryProjectKeyOf = (projectRoot) => (typeof projectRoot === "string" && projectRoot.trim() ? projectKeyOf(projectRoot.trim()) : null);
