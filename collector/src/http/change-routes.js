import { sendJson } from "./json-io.js";

const CHANGES_ROUTE = "/api/agents/changes";

export function createChangeRoutes({ readChanges }) {
  return {
    panel: {
      handlesGet: (pathname) => pathname === CHANGES_ROUTE,
      get: (res, url) => sendJson(res, 200, { files: readChanges.filesOf(url.searchParams.get("key") ?? "") }),
    },
  };
}
