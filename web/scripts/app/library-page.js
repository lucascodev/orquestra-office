import { headingSlug } from "../domain/library/doc-links.js";
import { matchingParts } from "../domain/office/word-match.js";
import { renderDoc, renderOutline } from "../view/library/library-view.js";

const HEADINGS = ".doc-text :is(h1, h2, h3)";
const FEWEST_HEADINGS = 3;
const READING_LINE_PX = 48;
const MARGIN_PX = 12;

function markWordsIn(root, words) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const texts = [];
  while (walker.nextNode()) texts.push(walker.currentNode);
  for (const node of texts) {
    const parts = matchingParts(node.data, words);
    if (!parts.some(({ isMatch }) => isMatch)) continue;
    node.replaceWith(...parts.map(({ text, isMatch }) => (isMatch ? Object.assign(document.createElement("mark"), { textContent: text }) : text)));
  }
}

/** The document open in the library, with its outline: where it scrolls to, what it marks and which heading is being read. */
export function createLibraryPage({ page, outline }) {
  let headings = [];

  const topOf = (element) => element.getBoundingClientRect().top - page.getBoundingClientRect().top + page.scrollTop;
  const scrollTo = (element) => { page.scrollTop = Math.max(0, topOf(element) - MARGIN_PX); };

  function showWhereItIs() {
    const line = page.scrollTop + READING_LINE_PX;
    const current = headings.findLastIndex((heading) => topOf(heading) <= line);
    for (const link of outline.querySelectorAll("[data-heading]")) {
      if (Number(link.dataset.heading) === Math.max(0, current)) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    }
  }

  function goToAnchor(anchor) {
    const heading = headings.find((candidate) => headingSlug(candidate.textContent) === anchor);
    if (heading) scrollTo(heading);
    return Boolean(heading);
  }

  page.addEventListener("scroll", showWhereItIs, { passive: true });
  outline.addEventListener("click", (event) => {
    const link = event.target.closest("[data-heading]");
    if (link) scrollTo(headings[Number(link.dataset.heading)]);
  });

  return {
    goToAnchor,
    clear() {
      headings = [];
      page.innerHTML = "";
      outline.innerHTML = "";
    },
    // A word searched for is what the person came for, so the page opens at the first one, unless a link asked for a heading.
    show(doc, { titles, cameFrom, words, anchor }) {
      page.innerHTML = renderDoc(doc, { titles, cameFrom });
      headings = [...page.querySelectorAll(HEADINGS)];
      const entries = headings.map((heading) => ({ text: heading.textContent, level: Number(heading.tagName.slice(1)) }));
      outline.innerHTML = renderOutline(entries.length < FEWEST_HEADINGS ? [] : entries);
      page.scrollTop = 0;
      const text = page.querySelector(".doc-text");
      if (words.length > 0 && text) markWordsIn(text, words);
      if (anchor && goToAnchor(anchor)) return;
      const firstMark = text?.querySelector("mark");
      if (firstMark) scrollTo(firstMark);
      showWhereItIs();
    },
  };
}
