import { readDocs } from "./lib/read-docs.mjs";
import { reportOnTheSide } from "./lib/side-report.mjs";

await reportOnTheSide("/events/library", (places) => ({ docs: readDocs(places) }));
