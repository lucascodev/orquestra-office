import { KIND_BY_EXTENSION } from "./attachment-rules.js";

const NAME_LIMIT = 80;
const UNSAFE_CHARACTERS = /[^\w.-]+/g;
const EDGE_DOTS_AND_DASHES = /^[.-]+|[.-]+$/g;
const DEFAULT_STEM = "anexo";

const extensionOf = (name) => (name.includes(".") ? name.split(".").pop().toLowerCase() : "");

// A file name safe on every system: letters, digits, dot, dash and underscore, never a path, never hidden.
export function safeAttachmentNameOf(name) {
  const base = String(name ?? "").split(/[\\/]/).pop().normalize("NFKD").replace(/[̀-ͯ]/g, "");
  const extension = extensionOf(base);
  const stem = (extension ? base.slice(0, -(extension.length + 1)) : base).replace(UNSAFE_CHARACTERS, "-").replace(EDGE_DOTS_AND_DASHES, "") || DEFAULT_STEM;
  const shortStem = stem.slice(0, NAME_LIMIT - extension.length - 1);
  return extension ? `${shortStem}.${extension}` : shortStem;
}

export const attachmentKindOf = (name) => KIND_BY_EXTENSION[extensionOf(String(name ?? ""))] ?? null;
