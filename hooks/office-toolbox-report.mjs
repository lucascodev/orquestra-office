import { readToolbox } from "./lib/read-toolbox.mjs";
import { reportOnTheSide } from "./lib/side-report.mjs";

await reportOnTheSide("/events/toolbox", (places) => ({ toolbox: readToolbox(places) }));
