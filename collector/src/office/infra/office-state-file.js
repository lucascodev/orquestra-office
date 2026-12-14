import { savedOfficeStateOf } from "../domain/saved-office-state.js";
import { createJsonStateFile } from "./json-state-file.js";

export const createOfficeStateFile = (dataDir) => createJsonStateFile({ dataDir, fileName: "office.json", what: "office state", savedOf: savedOfficeStateOf });
