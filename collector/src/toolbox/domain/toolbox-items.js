export const TOOLBOX_ITEM_LIMIT = 400;

const KINDS = new Set(["agent", "skill"]);
const ORIGINS = new Set(["project", "user", "plugin"]);
const NAME_LIMIT = 64;
const DESCRIPTION_LIMIT = 1_200;
const CONTROL_CHARACTERS = /[\u0000-\u001f\u007f]+/g;

const textOf = (value, limit) => (typeof value === "string" ? value.replace(CONTROL_CHARACTERS, " ").trim().slice(0, limit) : "");

function itemFrom(raw) {
  const name = textOf(raw?.name, NAME_LIMIT);
  if (!name || !KINDS.has(raw.kind) || !ORIGINS.has(raw.origin)) return [];
  return [{ kind: raw.kind, name, description: textOf(raw.description, DESCRIPTION_LIMIT), origin: raw.origin, from: textOf(raw.from, NAME_LIMIT) }];
}

export function toolboxItemsFrom(raw) {
  return Array.isArray(raw) ? raw.slice(0, TOOLBOX_ITEM_LIMIT).flatMap(itemFrom) : [];
}
