import { activeLanguage, LANGUAGE_TAGS } from "../data/text/language.js";
import { PAGE_TEXT } from "../data/text/page.js";

const PAIR_SEPARATOR = " ";
const KEY_SEPARATOR = ":";

function writeAttributes(element) {
  for (const pair of element.dataset.textAttributes.split(PAIR_SEPARATOR)) {
    const [attribute, key] = pair.split(KEY_SEPARATOR);
    element.setAttribute(attribute, PAGE_TEXT[key]);
  }
}

// Runs before the rest of the page, which goes on to write over some of these texts.
document.documentElement.lang = LANGUAGE_TAGS[activeLanguage()];
for (const element of document.querySelectorAll("[data-text]")) element.textContent = PAGE_TEXT[element.dataset.text];
for (const element of document.querySelectorAll("[data-text-attributes]")) writeAttributes(element);
