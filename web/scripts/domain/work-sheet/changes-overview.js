import { conflictsOf } from "../office/agent-changes.js";

const KIND_OF_MARKER = { "+": "add", "-": "del", " ": "same" };

/** The lines of a piece of a diff, each with its number in the file: the old one for a line that left, the new one for the rest. */
export function diffRows({ oldStart, newStart, lines }) {
  let oldLine = oldStart;
  let newLine = newStart;
  return lines.filter((line) => Object.hasOwn(KIND_OF_MARKER, line.charAt(0))).map((line) => {
    const kind = KIND_OF_MARKER[line.charAt(0)];
    const number = kind === "del" ? oldLine : newLine;
    if (kind !== "add" && oldLine !== null) oldLine += 1;
    if (kind !== "del" && newLine !== null) newLine += 1;
    return { kind, number, text: line.slice(1) };
  });
}

const changeOf = (agent) => ({ at, agentKey, hunks, isClipped }) => ({ at, isClipped, isByHelper: agentKey !== agent.key, hunks: hunks.map(diffRows) });

/** The files an agent changed, as its Mudanças tab shows them: each one's changes the newest first, and who else is in it. */
export function changesOverview(agent, files) {
  const conflicts = new Map(conflictsOf(agent).map(({ path, withNames }) => [path, withNames]));
  return files.map((file) => ({ ...file, conflictNames: conflicts.get(file.path) ?? [], changes: file.changes.map(changeOf(agent)).reverse() }));
}
