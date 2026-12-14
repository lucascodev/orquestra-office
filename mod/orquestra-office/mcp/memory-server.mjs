import { homedir } from "node:os";
import { createInterface } from "node:readline";
import { JSON_RPC_ERROR, errorOf } from "./lib/json-rpc.mjs";
import { createMcpServer } from "./lib/mcp-server.mjs";
import { createMemoryTools } from "./lib/memory-tools.mjs";
import { createOfficeClient } from "./lib/office-client.mjs";
import { canLookUpGitSafely, projectRootOf, workingFolderOf } from "./lib/project-root.mjs";

// The memory of this session's project, kept by the Orquestra Office on this machine and offered to the agent as three
// tools. stdout carries only the protocol; anything else goes to stderr.
const INSTRUCTIONS = "Memória do projeto no Orquestra Office: busque antes de decidir algo que pode já ter sido decidido, e salve o que a próxima sessão vai precisar saber.";

// Without this variable Windows looks for git.exe in the current folder before PATH, and that folder is the opened project.
process.env.NoDefaultCurrentDirectoryInExePath = "1";

const folder = workingFolderOf({ projectDir: process.env.OFFICE_PROJECT_DIR, cwd: process.cwd() });
const canUseGit = canLookUpGitSafely({ platform: process.platform, libuvVersion: process.versions.uv });
let projectRoot = null;
const lazyProjectRoot = () => (projectRoot ??= projectRootOf(folder, { canUseGit }));

const answer = createMcpServer({
  tools: createMemoryTools({ post: createOfficeClient({ home: homedir() }), projectRoot: lazyProjectRoot }),
  instructions: INSTRUCTIONS,
});

const send = (message) => process.stdout.write(`${JSON.stringify(message)}\n`);

async function handleLine(line) {
  if (!line.trim()) return;
  let message;
  try {
    message = JSON.parse(line);
  } catch {
    send(errorOf(null, JSON_RPC_ERROR.PARSE, "JSON inválido"));
    return;
  }
  try {
    const reply = await answer(message);
    if (reply) send(reply);
  } catch (error) {
    console.error(`orquestra-office memory: ${error.message}`);
    if (message?.id !== undefined) send(errorOf(message.id, JSON_RPC_ERROR.INVALID_REQUEST, "Falha ao atender o pedido"));
  }
}

createInterface({ input: process.stdin }).on("line", (line) => { handleLine(line); });
