// What a git command in a shell line does, for the history to show it as git does: a diff in its colors, a status by its
// marks and a commit by its message, the files it took and the hash it made.
export const GIT_KIND = Object.freeze({ DIFF: "diff", STATUS: "status", COMMIT: "commit" });

const SEGMENT_BREAK = /&&|\|\||;|\n/;
const GIT = /^\s*git\s+(?:-C\s+\S+\s+|-c\s+\S+\s+)*([\w-]+)(.*)$/s;
const MESSAGE = /(?:^|\s)(?:-m|--message)(?:=|\s+)(?:"((?:\\.|[^"\\])*)"|'([^']*)'|(\S+))/g;
const SHORT_HASH = 7;
// "[main 3350b6f] feat: x" as git commit prints it, or "3350b6f feat: x" as a one-line log does.
const COMMITTED = /^\[[^\]\s]+(?:\s\([^)]*\))?\s([0-9a-f]{7,40})\]\s+(.+)$/;
const LOGGED = /^([0-9a-f]{7,40})\s+(.+)$/;
const FLAG = /^-/;

const gitStepsOf = (command) => String(command ?? "").split(SEGMENT_BREAK).map((segment) => GIT.exec(segment)).filter(Boolean);

function kindOfStep([, verb, rest]) {
  if (verb === "diff" || verb === "show" || (verb === "log" && /\s(-p|--patch)\b/.test(rest))) return GIT_KIND.DIFF;
  if (verb === "status") return GIT_KIND.STATUS;
  return verb === "commit" ? GIT_KIND.COMMIT : null;
}

/** The kind of the git step whose output the command ends with: the last of its git steps that says how to read it. */
export function gitKindOf(command) {
  return gitStepsOf(command).map(kindOfStep).filter(Boolean).at(-1) ?? null;
}

const unescaped = (text) => text.replace(/\\(.)/g, "$1");

function messagesOf(rest) {
  return [...rest.matchAll(MESSAGE)].map(([, double, single, bare]) => unescaped(double ?? single ?? bare ?? "")).filter(Boolean);
}

function hashesOf(output) {
  return String(output ?? "").split("\n").map((line) => COMMITTED.exec(line.trim()) ?? LOGGED.exec(line.trim())).filter(Boolean).map(([, hash, title]) => ({ hash, title }));
}

/**
 * Each commit the command makes, by the first line of its message, with the hash the output shows for it when it does, and
 * the files the command added before committing.
 */
export function gitCommitsOf(command, output) {
  const steps = gitStepsOf(command);
  const hashes = hashesOf(output);
  const files = steps.filter(([, verb]) => verb === "add").flatMap(([, , rest]) => rest.trim().split(/\s+/)).filter((word) => word && !FLAG.test(word));
  const commits = steps.filter(([, verb]) => verb === "commit").map(([, , rest]) => {
    const [title = "", ...body] = messagesOf(rest);
    const made = hashes.find((line) => title && line.title.startsWith(title.slice(0, 40)));
    return { title: title.split("\n")[0], hasBody: body.length > 0 || title.includes("\n"), hash: made ? made.hash.slice(0, SHORT_HASH) : null };
  });
  return { commits: commits.filter((commit) => commit.title), files: [...new Set(files)] };
}
