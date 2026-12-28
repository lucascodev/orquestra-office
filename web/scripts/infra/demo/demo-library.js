import { matchesAll, wordsOf } from "../../domain/office/word-match.js";
import { DEMO_DOCS } from "./text/library.js";

const EVERY_PROJECT = DEMO_DOCS.map(([path, title, body]) => ({ path, title, text: `# ${title}\n\n${body}\n`, isTruncated: false }));
const FEWEST_DOCS = 1;

// Each project has a different part of them, so the bookcases do not all look alike.
const docsOf = (index) => EVERY_PROJECT.slice(0, Math.max(FEWEST_DOCS, EVERY_PROJECT.length - (index * 2) % EVERY_PROJECT.length));

export const demoDocCounts = (projects) => Object.fromEntries(Object.keys(projects).map((key, index) => [key, docsOf(index).length]));

export const demoLibrary = (projects, now) => ({
  projects: Object.values(projects).map(({ key, name }, index) => ({ key, name, updatedAt: now, docs: docsOf(index).map(({ path, title }) => ({ path, title })) })),
});

export const demoDoc = (path) => EVERY_PROJECT.find((candidate) => candidate.path === path) ?? null;

export function searchDemoDocs(query) {
  const words = wordsOf(query);
  const hasAWord = (line) => words.some((word) => matchesAll([word], [line]));
  return EVERY_PROJECT.filter(({ text }) => matchesAll(words, [text])).map(({ path, text }) => ({ path, excerpt: text.split("\n").find(hasAWord) ?? "" }));
}
