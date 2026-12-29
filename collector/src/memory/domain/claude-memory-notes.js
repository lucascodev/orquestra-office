import { cleanLineOf, cleanTextBlockOf } from "../../work/domain/values/clean-text.js";
import { MEMORY_LIMITS, NOTE_SOURCE } from "./memory-limits.js";

const INDEX_FILE = "MEMORY.md";
const EXTENSION = /\.md$/i;
const INDEX_LINK = /\[([^\]\n]+)\]\(([^)\s]+\.md)\)/gi;
const FRONTMATTER = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/;
const FIELD = /^\s*([\w-]+):[ \t]*(.*)$/gm;
const QUOTES = /^(["'])([\s\S]*)\1$/;
const WIKI_LINK = /\[\[([^[\]\n]{1,120})\]\]/g;
const KINDS = new Set(["user", "feedback", "project", "reference"]);

const nameOf = (fileName) => fileName.replace(EXTENSION, "");

function readNote(text) {
  const head = FRONTMATTER.exec(text);
  const fields = Object.fromEntries([...(head?.[1] ?? "").matchAll(FIELD)].map(([, key, value]) => [key, value.trim().replace(QUOTES, "$2")]));
  return { fields, body: text.slice(head?.[0].length ?? 0).trim() };
}

const titlesInIndex = (files) => new Map([...(files.find(({ name }) => name === INDEX_FILE)?.text ?? "").matchAll(INDEX_LINK)].map(([, title, file]) => [file, title]));

// The index only points at the notes; it is one itself where nothing else was kept.
const notesAmong = (files) => (files.length === 1 ? files : files.filter(({ name }) => name !== INDEX_FILE));

/**
 * The notes Claude Code keeps by itself in one project's folder, shaped as the office's own: named as its index names them,
 * tied to each other by those names, with secrets masked.
 */
export function claudeMemoryNotesOf({ folder, files }, projectKey) {
  const titles = titlesInIndex(files);
  const read = notesAmong(files).map((file) => ({ file, ...readNote(file.text) }));
  const titleOf = ({ file, fields }) => cleanLineOf(titles.get(file.name) ?? fields.name ?? nameOf(file.name), MEMORY_LIMITS.TITLE).trim() || nameOf(file.name);
  const titleByName = new Map(read.flatMap((note) => [[nameOf(note.file.name), titleOf(note)], ...(note.fields.name ? [[note.fields.name, titleOf(note)]] : [])]));
  const withNamedLinks = (text) => text.replace(WIKI_LINK, (link, name) => (titleByName.has(name.trim()) ? `[[${titleByName.get(name.trim())}]]` : link));

  return read.flatMap((note) => {
    const text = cleanTextBlockOf(withNamedLinks(note.body || note.fields.description || ""), MEMORY_LIMITS.CLAUDE_TEXT).trim();
    if (!text) return [];
    const { file, fields } = note;
    return [{
      id: `claude/${folder}/${file.name}`, projectKey, title: titleOf(note), text, tags: [], isPinned: false,
      source: NOTE_SOURCE.CLAUDE, kind: KINDS.has(fields.type) ? fields.type : null, author: null, sessionId: null,
      createdAt: file.modifiedAt, updatedAt: file.modifiedAt,
    }];
  });
}
