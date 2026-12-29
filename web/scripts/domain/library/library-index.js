import { compareNames } from "../text/list-order.js";
import { matchesAll, wordsOf } from "../office/word-match.js";

const NO_PROJECTS = [];
const NO_HITS = new Map();
const ROOT_FOLDER = "";
const README = /^readme(\.[\w-]+)?\.mdx?$/i;

const byName = (a, b) => compareNames(a.name, b.name);
const fileOf = (path) => path.slice(path.lastIndexOf("/") + 1);
const folderOf = (path) => (path.includes("/") ? path.slice(0, path.lastIndexOf("/")) : ROOT_FOLDER);
const readmeFirst = (a, b) => Number(README.test(b.file)) - Number(README.test(a.file)) || compareNames(a.file, b.file, { numeric: true });

function foldersOf(docs) {
  const folders = Map.groupBy(docs.map((doc) => ({ ...doc, file: fileOf(doc.path) })), ({ path }) => folderOf(path));
  return [...folders].sort(([a], [b]) => compareNames(a, b)).map(([folder, found]) => ({ folder, docs: found.sort(readmeFirst) }));
}

// A project that is gone falls back to the first one with something to read. The collector looks inside the texts: hits has
// the line it found in each document, and a title or a path is matched here, without waiting for it.
export function libraryIndex(library, { projectKey = null, query = "", hits = NO_HITS } = {}) {
  const projects = [...(library?.projects ?? NO_PROJECTS)].sort(byName);
  const chosen = projects.find(({ key }) => key === projectKey) ?? projects.find(({ docs }) => docs.length > 0) ?? projects[0] ?? null;
  const words = wordsOf(query);
  const docs = chosen?.docs ?? [];
  const found = docs.filter(({ path, title }) => hits.has(path) || matchesAll(words, [title, path])).map((doc) => ({ ...doc, excerpt: hits.get(doc.path) ?? "" }));
  return {
    projects: projects.map(({ key, name, docs: { length } }) => ({ key, name, docCount: length })),
    chosenKey: chosen?.key ?? null,
    updatedAt: chosen?.updatedAt || null,
    total: docs.length,
    foundCount: found.length,
    words,
    titles: new Map(docs.map(({ path, title }) => [path, title])),
    folders: foldersOf(found),
  };
}

export const firstDocOf = ({ folders }) => folders[0]?.docs[0]?.path ?? null;
