import { COMPOSER_TEXT } from "../../data/text/pt-br/composer.js";

const LINE_PREFIX = "- ";
const NAME_SEPARATOR = ": ";

// The agent gets plain text, so each attachment goes in as its name and the path it can open.
export function messageWithAttachments(text, attachments) {
  const typed = String(text ?? "").trim();
  if (!attachments.length) return typed;
  const lines = attachments.map(({ name, path }) => `${LINE_PREFIX}${name}${NAME_SEPARATOR}${path}`);
  return [typed || COMPOSER_TEXT.onlyAttachments, "", COMPOSER_TEXT.attachmentsHeading, ...lines].join("\n");
}

// The other way round, for the history: the text typed and the names attached, without the paths.
export function splitAttachments(message) {
  const text = String(message ?? "");
  const heading = text.lastIndexOf(`\n${COMPOSER_TEXT.attachmentsHeading}\n`);
  if (heading === -1) return { text, names: [] };
  const names = text.slice(heading + COMPOSER_TEXT.attachmentsHeading.length + 2).split("\n")
    .filter((line) => line.startsWith(LINE_PREFIX))
    .map((line) => line.slice(LINE_PREFIX.length).split(NAME_SEPARATOR)[0]);
  const typed = text.slice(0, heading).trim();
  return { text: typed === COMPOSER_TEXT.onlyAttachments ? "" : typed, names };
}
