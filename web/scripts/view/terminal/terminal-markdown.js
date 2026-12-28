import DOMPurify from "../../../vendor/purify.es.js";
import { Marked } from "../../../vendor/marked.esm.js";
import { AGENT_SHEET_TEXT } from "../../data/text/pt-br/agent-sheet.js";
import { esc } from "../shared/escape-html.js";
import { highlight } from "../shared/highlight-code.js";


DOMPurify.addHook("afterSanitizeAttributes", (node) => {
  if (node.tagName !== "A") return;
  node.setAttribute("target", "_blank");
  node.setAttribute("rel", "noopener noreferrer");
});

export function codeBlock(code, language) {
  return `<div class="code-block">
    <div class="code-head"><span>${esc(language || AGENT_SHEET_TEXT.plainText)}</span><button type="button" class="copy-btn" data-copy>${esc(AGENT_SHEET_TEXT.copyShort.idle)}</button></div>
    <pre><code class="hljs">${highlight(code, language)}</code></pre>
  </div>`;
}

const markdown = new Marked({
  gfm: true,
  breaks: true,
  renderer: { code: ({ text, lang }) => codeBlock(text, (lang ?? "").split(/\s/)[0]) },
});

export const renderMarkdown = (text) => DOMPurify.sanitize(markdown.parse(String(text ?? "")), { ADD_ATTR: ["target"] });
