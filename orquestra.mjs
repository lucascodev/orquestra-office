const MIN_NODE_MAJOR = 22;
const nodeMajor = Number(process.versions.node.split(".")[0]);

if (nodeMajor < MIN_NODE_MAJOR) {
  console.error(`Orquestra Office needs Node ${MIN_NODE_MAJOR} or newer; this is ${process.versions.node}.`);
  process.exit(1);
}

// Loaded only after the check, so an old Node says what it needs instead of failing on newer syntax.
const { runCli } = await import("./cli/run-cli.mjs");
process.exitCode = await runCli(process.argv.slice(2));
