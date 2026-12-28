import { isLoopbackHost } from "./loopback-host.js";

const hostNameOf = (link) => {
  try {
    return new URL(link).hostname;
  } catch {
    return "";
  }
};

// A phone cannot reach this machine's localhost, so the QR shows the network address whenever there is one.
export const phoneLinkOf = (urls) => urls.find((link) => !isLoopbackHost(hostNameOf(link))) ?? urls[0] ?? null;
