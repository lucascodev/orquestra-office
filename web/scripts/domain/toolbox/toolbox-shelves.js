import { compareNames } from "../text/list-order.js";
import { matchesAll, wordsOf } from "../office/word-match.js";

export const TOOLBOX_KINDS = ["agent", "skill"];
export const TOOLBOX_ORIGINS = ["project", "user", "plugin"];
export const EVERYTHING = "all";
const NO_ITEMS = [];

const byName = (a, b) => compareNames(a.name, b.name);
const byKindThenName = (a, b) => TOOLBOX_KINDS.indexOf(a.kind) - TOOLBOX_KINDS.indexOf(b.kind) || byName(a, b);
const byOriginThenPlace = (a, b) => TOOLBOX_ORIGINS.indexOf(a.origin) - TOOLBOX_ORIGINS.indexOf(b.origin) || compareNames(a.from, b.from);
const isChosen = (chosen, value) => chosen === EVERYTHING || chosen === value;
const withId = (item) => ({ ...item, id: [item.kind, item.origin, item.from, item.name].join(":") });

function groupsOf(items) {
  const groups = Map.groupBy(items, ({ origin, from }) => `${origin}:${from}`);
  return [...groups.values()].map((found) => ({ origin: found[0].origin, from: found[0].from, items: found.sort(byKindThenName) })).sort(byOriginThenPlace);
}

function choicesOf(values, items, valueOf) {
  return [{ value: EVERYTHING, count: items.length }, ...values.map((value) => ({ value, count: items.filter((item) => valueOf(item) === value).length }))];
}

// A room that is gone falls back to the first one, and without any room only the shared items show. Each filter counts what
// it would show with the other one as it is, so a count never promises more than a click brings.
export function toolboxShelves(toolbox, { projectKey = null, query = "", kind = EVERYTHING, origin = EVERYTHING, selectedId = null } = {}) {
  const rooms = [...(toolbox?.projects ?? NO_ITEMS)].sort(byName);
  const chosen = rooms.find((room) => room.key === projectKey) ?? rooms[0] ?? null;
  const all = [...(chosen?.items ?? NO_ITEMS), ...(toolbox?.shared?.items ?? NO_ITEMS)].map(withId);
  const words = wordsOf(query);
  const found = all.filter((item) => matchesAll(words, [item.name, item.description, item.from]));
  const ofOrigin = found.filter((item) => isChosen(origin, item.origin));
  const ofKind = found.filter((item) => isChosen(kind, item.kind));
  const groups = groupsOf(ofOrigin.filter((item) => isChosen(kind, item.kind)));
  const listed = groups.flatMap(({ items }) => items);
  return {
    projects: rooms.map(({ key, name }) => ({ key, name })),
    chosenKey: chosen?.key ?? null,
    updatedAt: Math.max(chosen?.updatedAt ?? 0, toolbox?.shared?.updatedAt ?? 0) || null,
    hasItems: all.length > 0,
    words, kind, origin, groups,
    total: listed.length,
    kinds: choicesOf(TOOLBOX_KINDS, ofOrigin, (item) => item.kind),
    origins: choicesOf(TOOLBOX_ORIGINS, ofKind, (item) => item.origin),
    selected: listed.find(({ id }) => id === selectedId) ?? listed[0] ?? null,
  };
}
