import createPurifier from "../../../vendor/purify.es.js";
import { Marked } from "../../../vendor/marked.esm.js";
import { esc } from "../shared/escape-html.js";
import { PLAN_PURIFY } from "../shared/plan-markdown.js";

const NOTE_LINK = "data-note-link";
const NOTE_LINK_START = "[[";
const WIKI_LINK = /\[\[([^[\]\n]{1,120})\]\]/g;
const WIKI_LINK_HERE = /^\[\[([^[\]\n]{1,120})\]\]/;
const WEB_LINK = /^(?:https?:|mailto:)/i;
const CHECKED = "☑ ";
const UNCHECKED = "☐ ";

// A note is as little trusted as a plan: the same tags, no raw HTML, no images. The one addition is the attribute that names
// another note, which only the renderer below writes.
const NOTE_PURIFY = Object.freeze({ ...PLAN_PURIFY, ALLOWED_ATTR: [...PLAN_PURIFY.ALLOWED_ATTR, NOTE_LINK], ADD_URI_SAFE_ATTR: [NOTE_LINK] });

const purifier = createPurifier();
purifier.addHook?.("afterSanitizeAttributes", (node) => {
  if (node.tagName !== "A") return;
  if (node.hasAttribute(NOTE_LINK)) {
    node.setAttribute("href", "#");
    return;
  }
  node.setAttribute("target", "_blank");
  node.setAttribute("rel", "noopener noreferrer");
});

/** The markdown step alone, before any sanitizer runs. A [[Title]] is a link only when there is a note to open. */
export function noteMarkdownHtml(text, hasNote) {
  const markdown = new Marked({
    gfm: true,
    breaks: true,
    extensions: [{
      name: "noteLink",
      level: "inline",
      start: (src) => src.indexOf(NOTE_LINK_START),
      tokenizer(src) {
        const match = WIKI_LINK_HERE.exec(src);
        return match ? { type: "noteLink", raw: match[0], title: match[1].trim() } : undefined;
      },
      renderer: ({ title }) => (hasNote(title) ? `<a ${NOTE_LINK}="${esc(title)}">${esc(title)}</a>` : esc(title)),
    }],
    renderer: {
      html: ({ text: raw }) => esc(raw),
      image: ({ text: alt }) => esc(alt),
      checkbox: ({ checked }) => (checked ? CHECKED : UNCHECKED),
      link({ href, tokens }) {
        const label = this.parser.parseInline(tokens);
        const address = String(href ?? "");
        return WEB_LINK.test(address) ? `<a href="${esc(address)}" title="${esc(address)}">${label}</a>` : label;
      },
    },
  });
  return markdown.parse(text);
}

function plainNoteHtml(text, hasNote) {
  let html = "";
  let last = 0;
  for (const match of text.matchAll(WIKI_LINK)) {
    const title = match[1].trim();
    html += esc(text.slice(last, match.index));
    html += hasNote(title) ? `<button type="button" class="memory-link" ${NOTE_LINK}="${esc(title)}">${esc(title)}</button>` : esc(title);
    last = match.index + match[0].length;
  }
  return `<div class="memory-note-plain">${html}${esc(text.slice(last))}</div>`;
}

// Where the sanitizer cannot run, the note is shown as plain text instead of trusting the markdown step alone.
export function renderNoteMarkdown(text, { hasNote = () => true } = {}) {
  if (!purifier.isSupported) return plainNoteHtml(text, hasNote);
  return purifier.sanitize(noteMarkdownHtml(text, hasNote), NOTE_PURIFY);
}
