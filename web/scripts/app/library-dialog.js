import { LIBRARY_TEXT } from "../data/text/pt-br/library.js";
import { firstDocOf, libraryIndex } from "../domain/library/library-index.js";
import { librarySummary, renderLibraryList, renderLibraryProjects } from "../view/library/library-view.js";
import { createLibraryPage } from "./library-page.js";
import { listenForListKeys } from "./list-keys.js";

const SEARCH_DELAY_MS = 250;
const NO_HITS = new Map();
const NO_WORDS = [];
const DOC = "[data-doc]";
const ANCHOR_MARK = "#";
// On a narrow screen only one of the two sides fits.
const SIDE = Object.freeze({ LIST: "list", PAGE: "page" });

export function createLibraryDialog({ dialog, control }) {
  const part = (name) => dialog.querySelector(`[data-library-${name}]`);
  const [panes, list, page, outline, projectSelect, search, status] = ["panes", "list", "page", "outline", "project", "search", "status"].map(part);
  const reader = createLibraryPage({ page, outline });
  let library = null;
  let projectKey = null;
  let openPath = null;
  let trail = [];
  let hits = NO_HITS;
  let searchTimer = null;

  function say(message, { isError = false } = {}) {
    status.textContent = message;
    status.classList.toggle("is-error", isError);
  }

  const showSide = (side) => { panes.dataset.side = side; };
  const indexNow = () => libraryIndex(library, { projectKey, query: search.value, hits });

  function render() {
    const index = indexNow();
    projectKey = index.chosenKey;
    projectSelect.innerHTML = renderLibraryProjects(index);
    projectSelect.disabled = index.projects.length === 0;
    list.innerHTML = renderLibraryList(index, openPath);
    say(librarySummary(index));
    return index;
  }

  function markOpen() {
    for (const link of list.querySelectorAll(DOC)) {
      if (link.dataset.doc === openPath) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    }
  }

  // Someone may pick another document before the first one arrives; only the last one picked is shown.
  async function openDoc(path, { anchor = "", words = NO_WORDS } = {}) {
    openPath = path;
    markOpen();
    reader.clear();
    if (path === null) return;
    const askedKey = projectKey;
    const doc = await control.loadDoc(askedKey, path);
    if (openPath !== path || projectKey !== askedKey) return;
    const { titles } = indexNow();
    if (doc) reader.show(doc, { titles, cameFrom: trail.at(-1) ?? null, words, anchor });
    else say(LIBRARY_TEXT.docFailed, { isError: true });
  }

  function pickDoc(path) {
    trail = [];
    showSide(SIDE.PAGE);
    openDoc(path, { words: indexNow().words });
  }

  function followLink(target) {
    const at = target.lastIndexOf(ANCHOR_MARK);
    const [path, anchor] = [target.slice(0, at), target.slice(at + 1)];
    if (path === openPath) {
      if (anchor) reader.goToAnchor(anchor);
      return;
    }
    trail = [...trail, openPath];
    openDoc(path, { anchor });
  }

  function goBackToDoc() {
    const path = trail.at(-1);
    trail = trail.slice(0, -1);
    openDoc(path);
  }

  function goBackToList() {
    showSide(SIDE.LIST);
    list.querySelector("[aria-current]")?.focus();
  }

  function forgetSearch() {
    clearTimeout(searchTimer);
    search.value = "";
    hits = NO_HITS;
    trail = [];
  }

  // The titles answer at once; what the collector finds inside the texts joins them when it arrives.
  async function searchTexts() {
    const query = search.value.trim();
    const askedKey = projectKey;
    const found = query ? await control.searchDocs(askedKey, query) : [];
    if (search.value.trim() !== query || projectKey !== askedKey) return;
    hits = new Map((found ?? []).map(({ path, excerpt }) => [path, excerpt]));
    render();
  }

  const showProject = () => openDoc(firstDocOf(render()));

  projectSelect.addEventListener("change", () => {
    projectKey = projectSelect.value;
    forgetSearch();
    showProject();
  });
  search.addEventListener("input", () => {
    hits = NO_HITS;
    showSide(SIDE.LIST);
    render();
    clearTimeout(searchTimer);
    searchTimer = setTimeout(searchTexts, SEARCH_DELAY_MS);
  });
  list.addEventListener("click", (event) => {
    const link = event.target.closest(DOC);
    if (link) pickDoc(link.dataset.doc);
  });
  page.addEventListener("click", (event) => {
    const link = event.target.closest("[data-doc-link]");
    if (link) {
      event.preventDefault();
      followLink(link.dataset.docLink);
    } else if (event.target.closest("[data-doc-back]")) goBackToDoc();
    else if (event.target.closest("[data-back]")) goBackToList();
  });
  part("close").addEventListener("click", () => dialog.close());
  listenForListKeys({ list, search, itemSelector: DOC });

  return {
    // Opened from a bookcase or a room, it starts on that project; otherwise it stays on the one read last.
    async show(preferredProjectKey = null) {
      projectKey = preferredProjectKey ?? projectKey;
      forgetSearch();
      list.innerHTML = "";
      reader.clear();
      showSide(SIDE.LIST);
      say(LIBRARY_TEXT.loading);
      if (!dialog.open) dialog.showModal();
      const loaded = await control.loadLibrary();
      if (!loaded || loaded.isCollectorOutdated) {
        say(loaded ? LIBRARY_TEXT.outdatedCollector : LIBRARY_TEXT.failed, { isError: true });
        return;
      }
      library = loaded;
      await showProject();
    },
  };
}
