import createPurifier from "../../../vendor/purify.es.js";
import { Marked } from "../../../vendor/marked.esm.js";
import { docLinkTarget } from "../../domain/library/doc-links.js";
import { esc } from "../shared/escape-html.js";
import { highlight } from "../shared/highlight-code.js";
import { PLAN_PURIFY } from "../shared/plan-markdown.js";

const DOC_LINK = "data-doc-link";
const WEB_LINK = /^(?:https?:|mailto:)/i;
const CHECKED = "☑ ";
const UNCHECKED = "☐ ";

// Documentation is as little trusted as a plan: the same tags, no raw HTML, no images. The one addition is the attribute
// that names another document of the library, which only the renderer below writes.
const DOC_PURIFY = Object.freeze({ ...PLAN_PURIFY, ALLOWED_ATTR: [...PLAN_PURIFY.ALLOWED_ATTR, DOC_LINK], ADD_URI_SAFE_ATTR: [DOC_LINK] });

const purifier = createPurifier();
purifier.addHook?.("afterSanitizeAttributes", (node) => {
  if (node.tagName !== "A") return;
  if (node.hasAttribute(DOC_LINK)) {
    node.setAttribute("href", "#");
    return;
  }
  node.setAttribute("target", "_blank");
  node.setAttribute("rel", "noopener noreferrer");
});

function linkRenderer(path, titles) {
  return function link({ href, tokens }) {
    const text = this.parser.parseInline(tokens);
    const address = String(href ?? "");
    if (WEB_LINK.test(address)) return `<a href="${esc(address)}" title="${esc(address)}">${text}</a>`;
    const target = docLinkTarget(path, address, titles);
    if (target === null) return text;
    return `<a ${DOC_LINK}="${esc(`${target.path}#${target.anchor}`)}" title="${esc(titles.get(target.path))}">${text}</a>`;
  };
}

/** The markdown step alone, before any sanitizer runs. A link to another document of the library names it. */
export function docMarkdownHtml(text, { path, titles }) {
  const markdown = new Marked({
    gfm: true,
    renderer: {
      html: ({ text: raw }) => esc(raw),
      image: ({ text: alt }) => esc(alt),
      checkbox: ({ checked }) => (checked ? CHECKED : UNCHECKED),
      code: ({ text: code, lang }) => `<pre><code class="hljs">${highlight(code, (lang ?? "").split(/\s/)[0])}</code></pre>`,
      link: linkRenderer(path, titles),
    },
  });
  return markdown.parse(text);
}

export function renderDocMarkdown(text, context) {
  if (!purifier.isSupported) return `<p class="plan-plain">${esc(text)}</p>`;
  return purifier.sanitize(docMarkdownHtml(text, context), DOC_PURIFY);
}
