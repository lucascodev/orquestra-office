import { readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { readHead } from "./read-head.mjs";

const DOC_FILE = /\.mdx?$/i;
const DOC_FOLDERS = new Set(["docs", "doc", "documentation"]);
const SKIPPED_FOLDERS = new Set(["node_modules", "vendor"]);
const FOLDER_DEPTH = 5;
const DOC_COUNT_LIMIT = 300;
const DOC_BYTES = 200_000;
const PROJECT_BYTES = 1_500_000;
const IS_WINDOWS = process.platform === "win32";

const pathKey = (path) => (IS_WINDOWS ? resolve(path).toLowerCase() : resolve(path));
const byName = (a, b) => a.name.localeCompare(b.name);

function entriesOf(dir) {
  try {
    return readdirSync(dir, { withFileTypes: true }).sort(byName);
  } catch {
    // A folder that does not exist holds nothing.
    return [];
  }
}

const isDoc = (entry) => entry.isFile() && DOC_FILE.test(entry.name);
const isOpenFolder = (entry) => entry.isDirectory() && !entry.name.startsWith(".") && !SKIPPED_FOLDERS.has(entry.name);

// A link counts as neither a file nor a folder here, so nothing outside the project is ever read.
function docsUnder(root, folder, depth) {
  const entries = entriesOf(join(root, folder));
  const here = entries.filter(isDoc).map((entry) => `${folder}/${entry.name}`);
  const deeper = depth > 1 ? entries.filter(isOpenFolder).flatMap((entry) => docsUnder(root, `${folder}/${entry.name}`, depth - 1)) : [];
  return [...here, ...deeper];
}

function docPaths(root) {
  const entries = entriesOf(root);
  const folders = entries.filter((entry) => entry.isDirectory() && DOC_FOLDERS.has(entry.name.toLowerCase()));
  return [...entries.filter(isDoc).map((entry) => entry.name), ...folders.flatMap((entry) => docsUnder(root, entry.name, FOLDER_DEPTH))];
}

function docAt(root, path) {
  try {
    const { text, isWhole } = readHead(join(root, path), DOC_BYTES);
    return { path, text, isTruncated: !isWhole };
  } catch {
    // Gone or locked since the folder was listed.
    return null;
  }
}

// The Markdown at the root of the project and in its docs folder. The home folder is nobody's project: its files are not read.
export function readDocs({ projectRoot, homeDir }) {
  if (pathKey(projectRoot) === pathKey(homeDir)) return [];
  const docs = [];
  let bytesLeft = PROJECT_BYTES;
  for (const path of docPaths(projectRoot).slice(0, DOC_COUNT_LIMIT)) {
    const doc = docAt(projectRoot, path);
    if (!doc) continue;
    bytesLeft -= Buffer.byteLength(doc.text);
    if (bytesLeft < 0) break;
    docs.push(doc);
  }
  return docs;
}
