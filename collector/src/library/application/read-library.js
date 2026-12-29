import { searchDocs } from "../domain/doc-search.js";

export function createReadLibrary({ book, projectNameOf }) {
  const isOpen = (projectKey) => projectNameOf(projectKey) !== null;
  return {
    shelves: () => ({ projects: book.shelves().filter(({ key }) => isOpen(key)).map((shelf) => ({ ...shelf, name: projectNameOf(shelf.key) })) }),
    doc: (projectKey, path) => (isOpen(projectKey) ? book.docOf(projectKey, path) : null),
    search: (projectKey, query) => ({ hits: isOpen(projectKey) ? searchDocs(book.docsOf(projectKey), query) : [] }),
  };
}
