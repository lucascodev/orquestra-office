import { spawn } from "node:child_process";

// Never through a shell, so no path or argument is read as a command. Resolves to whether the program ran and exited with 0.
const run = (command, args, options) => new Promise((resolve) => {
  const child = spawn(command, args, { windowsHide: true, ...options });
  child.on("error", () => resolve(false));
  child.on("close", (code) => resolve(code === 0));
});

export const runShown = (command, args, { cwd } = {}) => run(command, args, { cwd, stdio: "inherit" });

export const runQuietly = (command, args, { cwd } = {}) => run(command, args, { cwd, stdio: "ignore" });
