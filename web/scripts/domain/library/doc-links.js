const HAS_SCHEME = /^[a-z][a-z\d+.-]*:/i;
const ANCHOR_MARK = "#";
const QUERY = /\?.*$/;
const NOT_IN_A_SLUG = /[^\p{L}\p{N}\s_-]/gu;
const SPACE = /\s/g;

function decoded(text) {
  try {
    return decodeURIComponent(text);
  } catch {
    // A stray "%" is part of the name.
    return text;
  }
}

/** The name a heading gets in a link to it, as GitHub makes it. */
export const headingSlug = (text) => text.trim().toLocaleLowerCase().replace(NOT_IN_A_SLUG, "").replace(SPACE, "-");

function pathFrom(fromPath, target) {
  const parts = target.startsWith("/") ? [] : fromPath.split("/").slice(0, -1);
  for (const part of target.split("/")) {
    if (part === "..") {
      if (parts.length === 0) return null;
      parts.pop();
    } else if (part && part !== ".") parts.push(part);
  }
  return parts.join("/");
}

/** Where a link written in one document leads in the library, or null when that is not a document it has. */
export function docLinkTarget(fromPath, href, paths) {
  if (HAS_SCHEME.test(href) || href.startsWith("//")) return null;
  const at = href.indexOf(ANCHOR_MARK);
  const target = decoded((at < 0 ? href : href.slice(0, at)).replace(QUERY, ""));
  const anchor = at < 0 ? "" : decoded(href.slice(at + 1)).toLocaleLowerCase();
  const path = target ? pathFrom(fromPath, target) : fromPath;
  return path !== null && paths.has(path) ? { path, anchor } : null;
}
