import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

const RUNNER_COMMAND = "runner";
const WINDOWS_RUN_KEY = "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run";
const WINDOWS_ENTRY = "OrquestraOfficeRunner";
const MAC_LABEL = "office.orquestra.runner";
const LINUX_FILE = "orquestra-office-runner.desktop";

const xmlText = (text) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

// launchd starts programs with a bare PATH, where the claude command is usually missing, so yours goes along.
const macAgent = ({ nodePath, scriptPath, path }) => `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key><string>${MAC_LABEL}</string>
  <key>ProgramArguments</key>
  <array>${[nodePath, scriptPath, RUNNER_COMMAND].map((word) => `<string>${xmlText(word)}</string>`).join("")}</array>
  <key>EnvironmentVariables</key><dict><key>PATH</key><string>${xmlText(path)}</string></dict>
  <key>RunAtLoad</key><true/>
  <key>AbandonProcessGroup</key><true/>
</dict>
</plist>
`;

// A desktop entry reads backslashes twice, once as text and once as a quoted word, and % stands for a field code unless doubled.
const desktopWord = (word) => `"${word.replace(/["`$\\]/g, "\\$&").replaceAll("\\", "\\\\").replaceAll("%", "%%")}"`;

const linuxEntry = ({ nodePath, scriptPath }) => `[Desktop Entry]
Type=Application
Name=Orquestra Office runner
Exec=${desktopWord(nodePath)} ${desktopWord(scriptPath)} ${RUNNER_COMMAND}
Terminal=false
`;

function fileAutostart(path, content) {
  return {
    isOn: async () => existsSync(path),
    turnOn: async () => {
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, content);
      return true;
    },
    turnOff: async () => {
      rmSync(path, { force: true });
      return true;
    },
  };
}

function registryAutostart({ nodePath, scriptPath, run }) {
  const isOn = () => run("reg", ["query", WINDOWS_RUN_KEY, "/v", WINDOWS_ENTRY]);
  return {
    isOn,
    turnOn: () => run("reg", ["add", WINDOWS_RUN_KEY, "/v", WINDOWS_ENTRY, "/t", "REG_SZ", "/d", `"${nodePath}" "${scriptPath}" ${RUNNER_COMMAND}`, "/f"]),
    turnOff: async () => !(await isOn()) || run("reg", ["delete", WINDOWS_RUN_KEY, "/v", WINDOWS_ENTRY, "/f"]),
  };
}

// The user's own login items, so it needs no administrator and the system's settings screen lists it too.
export function createAutostart({ platform, env, home, nodePath, scriptPath, run }) {
  if (platform === "win32") return registryAutostart({ nodePath, scriptPath, run });
  if (platform === "darwin") {
    return fileAutostart(join(home, "Library", "LaunchAgents", `${MAC_LABEL}.plist`), macAgent({ nodePath, scriptPath, path: env.PATH ?? "" }));
  }
  return fileAutostart(join(env.XDG_CONFIG_HOME || join(home, ".config"), "autostart", LINUX_FILE), linuxEntry({ nodePath, scriptPath }));
}
