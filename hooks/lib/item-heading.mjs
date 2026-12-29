import { readHead } from "./read-head.mjs";

// The name and the description sit at the top of the file; the instructions below them are never read.
const HEAD_BYTES = 4096;
const NAME_LIMIT = 64;
const DESCRIPTION_LIMIT = 1_200;
const TOML_EXTENSION = ".toml";
const FRONTMATTER = /^\uFEFF?---\r?\n([\s\S]*?)(?:\r?\n---|$)/;
const BLOCK_SCALAR = /^[>|][+-]?$/;
const WRAPPING_QUOTES = /^(["'])(.*)\1$/;

const isContinuation = (line) => /^\s+\S/.test(line);
const tidy = (text, limit) => text.replace(/\s+/g, " ").trim().replace(WRAPPING_QUOTES, "$2").slice(0, limit);

// A value may go on over the next indented lines, folded (">") or not.
function yamlField(frontmatter, name) {
  const lines = frontmatter.split(/\r?\n/);
  const at = lines.findIndex((line) => line.startsWith(`${name}:`));
  if (at < 0) return "";
  const first = lines[at].slice(name.length + 1).trim();
  const rest = [];
  for (const line of lines.slice(at + 1)) {
    if (line.trim() !== "" && !isContinuation(line)) break;
    rest.push(line);
  }
  return [BLOCK_SCALAR.test(first) ? "" : first, ...rest].join(" ");
}

const tomlField = (head, name) => new RegExp(`^${name}\\s*=\\s*("""|'''|"|')([\\s\\S]*?)\\1`, "m").exec(head)?.[2] ?? "";

export function headingOf(file) {
  let head;
  try {
    head = readHead(file, HEAD_BYTES).text;
  } catch {
    // A skill folder without its file, or a file that went away meanwhile, is simply not listed.
    return null;
  }
  const isToml = file.toLowerCase().endsWith(TOML_EXTENSION);
  const frontmatter = isToml ? head : FRONTMATTER.exec(head)?.[1] ?? "";
  const fieldOf = isToml ? tomlField : yamlField;
  return { name: tidy(fieldOf(frontmatter, "name"), NAME_LIMIT), description: tidy(fieldOf(frontmatter, "description"), DESCRIPTION_LIMIT) };
}
