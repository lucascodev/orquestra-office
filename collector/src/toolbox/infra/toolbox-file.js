import { createJsonStateFile } from "../../office/infra/json-state-file.js";

export const createToolboxFile = (dataDir) => createJsonStateFile({ dataDir, fileName: "toolbox.json", what: "the agents and skills" });
