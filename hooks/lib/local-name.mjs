import { lookup as systemLookup } from "node:dns/promises";

const LOCAL_NAME = /^[a-z0-9-]+\.localhost$/;
const IPV4_LOOPBACK = "127.0.0.1";
const IPV6_LOOPBACK = "[::1]";
const PLAIN_PROTOCOL = "http:";

export const isLocalName = (name) => typeof name === "string" && LOCAL_NAME.test(name);

function withHost(officeUrl, hostname) {
  const url = new URL(officeUrl);
  url.hostname = hostname;
  return url.origin;
}

// A browser may take a *.localhost name to ::1 before 127.0.0.1. The name is used only when the same office, holding this machine's
// secret, answers on ::1 too; otherwise another process could be there and would receive the pairing code and the cookie.
export async function localNameUrlOf({ officeUrl, localName, isOfficeAt }) {
  const { protocol, hostname } = new URL(officeUrl);
  if (!isLocalName(localName) || protocol !== PLAIN_PROTOCOL || hostname !== IPV4_LOOPBACK) return null;
  return (await isOfficeAt(withHost(officeUrl, IPV6_LOOPBACK))) ? withHost(officeUrl, localName) : null;
}

// Chrome, Edge and Firefox resolve *.localhost by themselves. Safari asks the system, and older versions of macOS do not know the name.
export async function canOpenByName(name, { platform = process.platform, lookup = systemLookup } = {}) {
  if (platform !== "darwin") return true;
  return lookup(name).then(() => true, () => false);
}
