import { projectKeyOf } from "../../office/domain/project-key.js";

const NOT_IN_A_FOLDER_NAME = /[^a-z0-9]/gi;

// Claude Code names a project's folder after its path, with a dash for everything else, which cannot be undone.
const folderNameOf = (projectKey) => projectKey.replace(NOT_IN_A_FOLDER_NAME, "-").toLowerCase();
const parentOf = (projectKey) => projectKey.slice(0, projectKey.lastIndexOf("/"));

/**
 * Which project a folder of Claude Code belongs to: one the office knows or one its transcripts name. With neither, a
 * folder beside a known project is taken as its neighbor, and any other keeps its own name.
 */
export function createClaudeProjectFinder(folders, knownProjectKeys) {
  // A session also works in folders inside the project; only the one that gives the folder its name is the project.
  const named = folders.flatMap(({ folder, workingFolders }) => workingFolders.map(projectKeyOf).filter((key) => folderNameOf(key) === folder.toLowerCase()));
  const projectKeys = [...knownProjectKeys, ...named];
  const byFolderName = new Map(projectKeys.map((key) => [folderNameOf(key), key]));
  const parents = [...new Set(projectKeys.map(parentOf))].filter(Boolean).sort((a, b) => b.length - a.length);

  return function projectKeyOfFolder(folder) {
    const name = folder.toLowerCase();
    const known = byFolderName.get(name);
    if (known) return known;
    const parent = parents.find((candidate) => name.startsWith(`${folderNameOf(candidate)}-`));
    return parent ? `${parent}/${name.slice(folderNameOf(parent).length + 1)}` : name;
  };
}
