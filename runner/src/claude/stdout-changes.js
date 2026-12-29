import { lineReader, parseEvent } from "./json-lines.js";
import { undecidedToolOf } from "./permission-prompt.js";
import { changesOf } from "./stream-changes.js";

const IGNORE = () => {};

export function stdoutChanges(onChange, onUndecidedTool = IGNORE) {
  return lineReader((line) => {
    const event = parseEvent(line);
    if (!event) return;
    const undecided = undecidedToolOf(event);
    if (undecided) onUndecidedTool(undecided);
    for (const change of changesOf(event)) onChange(change);
  });
}
