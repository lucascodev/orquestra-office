import { cleanLineOf, cleanTextBlockOf } from "../../work/domain/values/clean-text.js";

export const LIBRARY_LIMITS = Object.freeze({ DOCS_PER_PROJECT: 300, TITLE: 120, PATH: 260, TEXT: 200_000 });

const FRONT_MATTER = /^\uFEFF?---\r?\n[\s\S]*?\r?\n---\r?\n/;
const HEADING = /^#\s+(.+?)\s*#*\s*$/m;
const HTML_HEADING = /<h1[^>]*>([^<]+)<\/h1>/i;
const MARKUP = /[*_`]|!?\[|\]\([^)]*\)/g;
const EXTENSION = /\.mdx?$/i;
const PARENT_FOLDER = /(^|\/)\.\.(\/|$)/;
const HEAD_LENGTH = 4_000;

const fileNameOf = (path) => path.slice(path.lastIndexOf("/") + 1).replace(EXTENSION, "");

function titleOf(text, path) {
  const head = text.replace(FRONT_MATTER, "").slice(0, HEAD_LENGTH);
  const written = HEADING.exec(head)?.[1] ?? HTML_HEADING.exec(head)?.[1] ?? "";
  return cleanLineOf(written.replace(MARKUP, ""), LIBRARY_LIMITS.TITLE).trim() || fileNameOf(path);
}

function docFrom(raw) {
  const path = cleanLineOf(raw?.path, LIBRARY_LIMITS.PATH).trim();
  if (!EXTENSION.test(path) || PARENT_FOLDER.test(path)) return [];
  const text = cleanTextBlockOf(raw.text, LIBRARY_LIMITS.TEXT);
  if (!text.trim()) return [];
  return [{ path, title: titleOf(text, path), text, isTruncated: raw.isTruncated === true || raw.text.length > LIBRARY_LIMITS.TEXT }];
}

export function libraryDocsFrom(raw) {
  if (!Array.isArray(raw)) return [];
  const byPath = new Map(raw.slice(0, LIBRARY_LIMITS.DOCS_PER_PROJECT).flatMap(docFrom).map((doc) => [doc.path, doc]));
  return [...byPath.values()];
}
