import { createJsonStateFile } from "../../office/infra/json-state-file.js";

export const createLibraryFile = (dataDir) => createJsonStateFile({ dataDir, fileName: "library.json", what: "the projects' documentation" });
