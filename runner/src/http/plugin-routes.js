import { PLUGIN_OUTCOME } from "../plugins/plugin-catalog.js";

const STATUS_OF_OUTCOME = { [PLUGIN_OUTCOME.DONE]: 200, [PLUGIN_OUTCOME.INVALID]: 400, [PLUGIN_OUTCOME.UNKNOWN]: 404, [PLUGIN_OUTCOME.FAILED]: 502 };
const QUERY_LIMIT = 100;

// What the page may do with plugins, each behind the runner's token like the sessions are.
export function createPluginRoutes({ catalog, readJsonBody }) {
  const answerOf = ({ outcome, error }) => ({ status: STATUS_OF_OUTCOME[outcome], body: error ? { error } : {} });

  const posts = {
    "/plugins/install": (body) => catalog.install(body?.pluginId),
    "/plugins/enable": (body) => catalog.setEnabled(body?.pluginId, true),
    "/plugins/disable": (body) => catalog.setEnabled(body?.pluginId, false),
    "/plugins/marketplaces": (body) => catalog.addMarketplace(body?.source),
  };

  return {
    handlesGet: (pathname) => pathname === "/plugins",
    handlesPost: (pathname) => Object.hasOwn(posts, pathname),
    async get(url) {
      try {
        return { status: 200, body: await catalog.overview((url.searchParams.get("q") ?? "").slice(0, QUERY_LIMIT)) };
      } catch (error) {
        return { status: 502, body: { error: error.message } };
      }
    },
    async post(req, pathname) {
      return answerOf(await posts[pathname](await readJsonBody(req)));
    },
  };
}
