import hljs from "../../../vendor/highlight.min.js";
import { esc } from "./escape-html.js";

export function highlight(code, language) {
  const known = language && hljs.getLanguage(language) ? language : null;
  return known ? hljs.highlight(code, { language: known, ignoreIllegals: true }).value : esc(code);
}
