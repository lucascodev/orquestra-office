const FENCE = "---";
const FIELD = /^([\w.-]{1,60}):\s*(.*)$/;
const FIELD_LIMIT = 20;
const VALUE_QUOTES = /^(["'])(.*)\1$/;

const unquoted = (value) => value.replace(VALUE_QUOTES, "$2");

// A Markdown file that opens with a YAML block between "---" lines: its simple "key: value" fields and the text after it.
// Anything that is not such a block is left to the Markdown as written.
export function splitFrontMatter(text) {
  const lines = String(text ?? "").split("\n");
  if (lines[0]?.trim() !== FENCE) return { fields: [], body: String(text ?? "") };
  const end = lines.findIndex((line, index) => index > 0 && line.trim() === FENCE);
  if (end === -1) return { fields: [], body: String(text ?? "") };
  const fields = lines.slice(1, end).map((line) => FIELD.exec(line.trim())).filter(Boolean).slice(0, FIELD_LIMIT)
    .map(([, key, value]) => ({ key, value: unquoted(value.trim()) }));
  return { fields, body: lines.slice(end + 1).join("\n").replace(/^\n+/, "") };
}
