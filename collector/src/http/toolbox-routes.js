import { sendJson } from "./json-io.js";

const REPORT_ROUTE = "/events/toolbox";
const TOOLBOX_ROUTE = "/api/toolbox";

export function createToolboxRoutes({ recordToolbox, readToolbox }) {
  return {
    activity: { [REPORT_ROUTE]: (payload) => recordToolbox({ projectRoot: payload?.projectRoot, toolbox: payload?.toolbox }) },
    panel: { handlesGet: (pathname) => pathname === TOOLBOX_ROUTE, get: (res) => sendJson(res, 200, readToolbox()) },
  };
}
