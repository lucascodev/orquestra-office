import { sendJson } from "./json-io.js";

const REPORT_ROUTE = "/events/library";
const LIBRARY_ROUTE = "/api/library";
const DOC_ROUTE = "/api/library/doc";
const SEARCH_ROUTE = "/api/library/search";
const PANEL_ROUTES = new Set([LIBRARY_ROUTE, DOC_ROUTE, SEARCH_ROUTE]);
const QUERY_LIMIT = 100;

export function createLibraryRoutes({ recordDocs, readLibrary }) {
  function get(res, url) {
    if (url.pathname === LIBRARY_ROUTE) return sendJson(res, 200, readLibrary.shelves());
    const projectKey = url.searchParams.get("project") ?? "";
    if (url.pathname === SEARCH_ROUTE) return sendJson(res, 200, readLibrary.search(projectKey, (url.searchParams.get("q") ?? "").slice(0, QUERY_LIMIT)));
    const doc = readLibrary.doc(projectKey, url.searchParams.get("path") ?? "");
    return doc ? sendJson(res, 200, doc) : sendJson(res, 404, { error: "no such document" });
  }

  return {
    activity: { [REPORT_ROUTE]: (payload) => recordDocs({ projectRoot: payload?.projectRoot, docs: payload?.docs }) },
    panel: { handlesGet: (pathname) => PANEL_ROUTES.has(pathname), get },
  };
}
