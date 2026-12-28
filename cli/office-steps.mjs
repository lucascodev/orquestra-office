import { join } from "node:path";
import { DEFAULT_OFFICE_URL } from "../hooks/lib/office-url.mjs";
import { isTrueWithin } from "./wait-until.mjs";

const HEALTH_TIMEOUT_MS = 2_000;
const COLLECTOR_START_LIMIT_MS = 60_000;
const LAN_COMPOSE_FILES = ["-f", "compose.yaml", "-f", "compose.lan.yaml"];
const REMOVE_FLAG = "--remove";

// Each step is a program that already existed on its own: the installers, Docker Compose and the opener.
export function createOfficeSteps({ officeDir, nodePath, runShown, runQuietly, fetchHealth = fetch }) {
  const hookScript = (file, args = []) => runShown(nodePath, [join(officeDir, "hooks", file), ...args], { cwd: officeDir });
  const compose = (args) => runShown("docker", ["compose", ...args], { cwd: officeDir });

  const isCollectorUp = () => fetchHealth(`${DEFAULT_OFFICE_URL}/health`, { signal: AbortSignal.timeout(HEALTH_TIMEOUT_MS) }).then((answer) => answer.ok, () => false);

  return {
    isDockerUp: () => runQuietly("docker", ["info"]),
    installHooks: ({ installer, installArgs }) => hookScript(installer, installArgs),
    removeHooks: ({ installer }) => hookScript(installer, [REMOVE_FLAG]),
    startCollector: ({ isLan }) => compose([...(isLan ? LAN_COMPOSE_FILES : []), "up", "-d", "--build"]),
    stopCollector: () => compose(["stop"]),
    removeCollector: () => compose(["down"]),
    isCollectorUp,
    isCollectorReady: () => isTrueWithin(isCollectorUp, COLLECTOR_START_LIMIT_MS),
    openOffice: () => hookScript("open-office.mjs"),
  };
}
