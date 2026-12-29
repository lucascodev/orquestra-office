import { homedir } from "node:os";
import { join } from "node:path";
import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { officeFilesOf } from "../hooks/lib/office-home.mjs";
import { createAutostart } from "./autostart.mjs";
import { createCommands } from "./commands.mjs";
import { createOfficeSteps } from "./office-steps.mjs";
import { createRunnerProcess } from "./runner-process.mjs";
import { runQuietly, runShown } from "./run-program.mjs";
import { installedTools } from "./tools.mjs";

const OFFICE_DIR = fileURLToPath(new URL("..", import.meta.url));
const LAN_FLAG = "--lan";
const DEFAULT_COMMAND = "start";
const USAGE = `Usage: node orquestra.mjs [command]

  (none)          install the hooks, start the collector and the runner, and open the office
  stop            stop the collector and the runner
  status          say what is running
  runner          start only the runner
  autostart       start the runner when you log in; "autostart off" undoes it
  uninstall       remove the hooks and autostart, and take the collector down

  ${LAN_FLAG}           with no command: also serve your local network, on OFFICE_LAN_IP from .env`;

export async function runCli(args) {
  const home = homedir();
  // Version managers hand out a path that changes on every shell; the real one still exists at the next login.
  const nodePath = realpathSync(process.execPath);
  const autostart = createAutostart({ platform: process.platform, env: process.env, home, nodePath, scriptPath: join(OFFICE_DIR, "orquestra.mjs"), run: runQuietly });
  const commands = createCommands({
    tools: () => installedTools({ env: process.env, home }),
    steps: createOfficeSteps({ officeDir: OFFICE_DIR, nodePath, runShown, runQuietly }),
    runner: createRunnerProcess({ officeHome: officeFilesOf(home).dir, mainPath: join(OFFICE_DIR, "runner", "src", "main.js"), nodePath, cwd: home, env: process.env }),
    autostart,
    say: (text) => console.log(text),
  });

  const isLan = args.includes(LAN_FLAG);
  const words = args.filter((word) => word !== LAN_FLAG);
  const name = words.join(" ") || DEFAULT_COMMAND;
  if (!Object.hasOwn(commands, name)) {
    console.log(USAGE);
    return name === "help" || name === "--help" ? 0 : 1;
  }
  try {
    return (await commands[name]({ isLan })) ? 0 : 1;
  } catch (error) {
    console.error(error.message);
    return 1;
  }
}
