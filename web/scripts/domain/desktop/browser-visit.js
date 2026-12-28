import { mcpToolOf } from "../terminal/mcp-tool.js";

const SEARCH = "search-web";
const OPEN = "open-page";
const WEB_ADDRESS = /https?:\/\/[^\s"'<>\\)]+/;
const BROWSER_SERVER = /chrome|playwright|browser/i;
const NO_VISIT = Object.freeze({ query: null, address: null });

const isBrowserTool = (entry) => BROWSER_SERVER.test(mcpToolOf(entry.toolName)?.serverId ?? "");
const addressIn = (entry) => WEB_ADDRESS.exec(`${entry.detail ?? ""} ${entry.subject ?? ""}`)?.[0] ?? null;

export const isBrowsing = (entry) => entry?.kind === "tool" && (entry.summaryId === SEARCH || entry.summaryId === OPEN || isBrowserTool(entry));

/** What an agent is looking up or which page it has open; a click in a browser is still on the last page it went to. */
export function browserVisit(entries) {
  const last = entries.findLast(isBrowsing);
  if (!last) return NO_VISIT;
  if (last.summaryId === SEARCH) return { query: String(last.detail ?? "").trim() || null, address: null };
  const onPage = entries.findLast((entry) => isBrowsing(entry) && addressIn(entry));
  return { query: null, address: onPage ? addressIn(onPage) : null };
}

/** The site and the name of the page of an address, as a tab and a heading show them. */
export function pageNameOf(address) {
  try {
    const { hostname, pathname } = new URL(address);
    const last = decodeURIComponent(pathname).split("/").filter(Boolean).at(-1) ?? "";
    const words = last.replace(/\.\w+$/, "").replace(/[-_]+/g, " ").trim();
    return { site: hostname, title: words || hostname };
  } catch {
    return { site: address, title: address };
  }
}
