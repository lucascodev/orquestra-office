const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);
const LOCAL_NAME_SUFFIX = ".localhost";

// On this machine the page can tell you which command pairs it; elsewhere it points you to a paired browser instead.
export function isLoopbackHost(hostname) {
  const name = String(hostname ?? "").toLowerCase();
  return LOOPBACK_HOSTS.has(name) || name.endsWith(LOCAL_NAME_SUFFIX);
}
