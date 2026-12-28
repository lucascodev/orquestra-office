const CODEX_PLACES = new Set([".codex/agents", ".agents/skills"]);
const EMPHASIS = /\*\*|`/g;
// Most descriptions say what the item does and then when it applies, in a sentence that opens with one of these. Some say
// only when.
const WHEN_SENTENCE = /(?:^|(?<=[.!?…]["”')]?\s+))(?=(?:Use|Usar|Acione|Invoque|Também use|Não use|Esta skill deve ser usada|Invoke|Triggers?|Also use|Reach for|Do not use|This skill should be used)\b)/;

/** A description as two parts to read: what the item does and when to use it. */
export function purposeOf(description) {
  const plain = (description ?? "").replace(EMPHASIS, "").trim();
  const at = plain.search(WHEN_SENTENCE);
  return at < 0 ? { does: plain, when: "" } : { does: plain.slice(0, at).trim(), when: plain.slice(at).trim() };
}

export const isOfCodex = ({ from }) => CODEX_PLACES.has(from);

// What to type in a session to ask for the item by name. Codex has no way to call an agent by name.
export function callOf({ kind, name, origin, from }) {
  const fullName = origin === "plugin" ? `${from}:${name}` : name;
  if (isOfCodex({ from })) return kind === "skill" ? `$${fullName}` : null;
  return kind === "skill" ? `/${fullName}` : `@agent-${fullName}`;
}
