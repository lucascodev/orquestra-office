// What an agent can open by path: images, PDFs and plain text. Nothing that would run if clicked.
export const ATTACHMENT_KIND = Object.freeze({ IMAGE: "image", DOCUMENT: "document", TEXT: "text" });

export const KIND_BY_EXTENSION = Object.freeze({
  png: ATTACHMENT_KIND.IMAGE, jpg: ATTACHMENT_KIND.IMAGE, jpeg: ATTACHMENT_KIND.IMAGE, gif: ATTACHMENT_KIND.IMAGE, webp: ATTACHMENT_KIND.IMAGE,
  pdf: ATTACHMENT_KIND.DOCUMENT,
  txt: ATTACHMENT_KIND.TEXT, md: ATTACHMENT_KIND.TEXT, json: ATTACHMENT_KIND.TEXT, csv: ATTACHMENT_KIND.TEXT, log: ATTACHMENT_KIND.TEXT,
  yaml: ATTACHMENT_KIND.TEXT, yml: ATTACHMENT_KIND.TEXT, toml: ATTACHMENT_KIND.TEXT, xml: ATTACHMENT_KIND.TEXT, html: ATTACHMENT_KIND.TEXT,
  css: ATTACHMENT_KIND.TEXT, js: ATTACHMENT_KIND.TEXT, ts: ATTACHMENT_KIND.TEXT, tsx: ATTACHMENT_KIND.TEXT, jsx: ATTACHMENT_KIND.TEXT,
  py: ATTACHMENT_KIND.TEXT, rs: ATTACHMENT_KIND.TEXT, go: ATTACHMENT_KIND.TEXT, java: ATTACHMENT_KIND.TEXT, cs: ATTACHMENT_KIND.TEXT,
  sql: ATTACHMENT_KIND.TEXT, diff: ATTACHMENT_KIND.TEXT, patch: ATTACHMENT_KIND.TEXT,
});

// The attachments the page shows as pictures, by the type the browser is told.
export const IMAGE_MEDIA_TYPES = Object.freeze({ png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", webp: "image/webp" });

export const ATTACHMENT_BYTES_LIMIT = 8 * 1024 * 1024;
// Kept long enough for the agent to read them in its next turns, then swept so the folder does not grow forever.
export const ATTACHMENT_KEEP_MS = 3 * 24 * 60 * 60 * 1000;
