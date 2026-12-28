import { matchesAll, matchingParts, wordsOf } from "../office/word-match.js";
import { linkedTitlesOf } from "./memory-graph.js";
import { filterProjects, isKeptByClaude, memoryProjects } from "./memory-notes.js";

// The office's own notes in one shelf; the ones Claude Code keeps are told apart by what it says they are about.
export const NOTE_SHELF = Object.freeze({ OFFICE: "office", FEEDBACK: "feedback", PROJECT: "project", USER: "user", REFERENCE: "reference", OTHER: "other" });
const SHELVES = Object.values(NOTE_SHELF);
const LINE_BREAK = /\r?\n/;
const INLINE_MARKS = /\*\*|__|`|\[\[|\]\]/g;
const LINE_MARK = /^\s*(?:#{1,6}|[-*+>]|\d+\.|\|)\s+/;
const EXCERPT_LIMIT = 160;
const LEAD_LENGTH = 40;
const CUT = "…";

export const shelfOf = (note) => (isKeptByClaude(note) ? note.kind ?? NOTE_SHELF.OTHER : NOTE_SHELF.OFFICE);

const plainLinesOf = (text) => text.split(LINE_BREAK).map((line) => line.replace(INLINE_MARKS, "").replace(LINE_MARK, "").trim()).filter(Boolean);

/** The line that shows why the note was found, or its first one. */
export function excerptOf(text, words) {
  const lines = plainLinesOf(text);
  const found = words.length > 0 ? lines.find((line) => words.some((word) => matchesAll([word], [line]))) : null;
  const line = found ?? lines[0] ?? "";
  const before = found ? matchingParts(line, words)[0] : null;
  const start = before && !before.isMatch ? Math.max(0, before.text.length - LEAD_LENGTH) : 0;
  const end = start + EXCERPT_LIMIT;
  return `${start > 0 ? CUT : ""}${line.slice(start, end)}${end < line.length ? CUT : ""}`;
}

const sameTitle = (a, b) => a.localeCompare(b, undefined, { sensitivity: "base" }) === 0;
export const noteNamed = (notes, projectKey, title) => notes.find((note) => note.projectKey === projectKey && sameTitle(note.title, title)) ?? null;

/** The notes this one names and the ones that name it, each once. */
export function relatedNotes(notes, note) {
  const named = new Set(linkedTitlesOf(note.text).map((title) => noteNamed(notes, note.projectKey, title)).filter((other) => other && other.id !== note.id));
  const namedBy = notes.filter((other) => other.id !== note.id && other.projectKey === note.projectKey && !named.has(other) && linkedTitlesOf(other.text).some((title) => sameTitle(title, note.title)));
  return { names: [...named], namedBy };
}

function groupsOf(notes, words, projects) {
  const nameOf = new Map(projects.map(({ key, name }) => [key, name]));
  const groups = Map.groupBy(notes, ({ projectKey }) => projectKey);
  return [...groups].map(([projectKey, found]) => ({ projectKey, name: nameOf.get(projectKey) ?? projectKey, notes: found.map((note) => ({ ...note, excerpt: excerptOf(note.text, words) })) }));
}

/** What the memory screen lists: the projects to pick from, how many notes sit in each shelf and the ones found, by project. */
export function memoryIndex(data, { projectKey = null, query = "", shelf = null } = {}, officeProjects = []) {
  const withNotes = memoryProjects(data.notes, data.projectNames);
  const words = wordsOf(query);
  const matching = data.notes.filter((note) => (!projectKey || note.projectKey === projectKey) && matchesAll(words, [note.title, note.text, ...note.tags]));
  const found = matching.filter((note) => !shelf || shelfOf(note) === shelf);
  return {
    projects: filterProjects(withNotes, officeProjects, projectKey),
    projectKey,
    words,
    shelf,
    shelves: SHELVES.map((id) => ({ id, count: matching.filter((note) => shelfOf(note) === id).length })).filter(({ id, count }) => count > 0 || id === shelf),
    matchingCount: matching.length,
    total: data.notes.length,
    found,
    groups: groupsOf(found, words, withNotes),
  };
}
