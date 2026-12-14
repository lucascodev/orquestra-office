import { createJsonStateFile } from "../../office/infra/json-state-file.js";

export const createMemoryFile = (dataDir) => createJsonStateFile({ dataDir, fileName: "memory.json", what: "the memory" });
