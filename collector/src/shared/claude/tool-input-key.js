const FNV_OFFSET = 0x811c9dc5;
const FNV_PRIME = 0x01000193;
const SECOND_SEED = 0x9e3779b9;
const RADIX = 36;

function fnv1a(text, seed) {
  let hash = seed;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, FNV_PRIME);
  }
  return (hash >>> 0).toString(RADIX);
}

// A short fingerprint of what a tool was asked to do, to tell a held call from the one that later ran. The permission hook
// carries no id of the call, and the input can be a whole file being written, so only this is kept. It matches calls and
// guards nothing: two FNV-1a passes and the length are enough, in plain integer math, fast on a large input.
export function toolInputKeyOf(toolInput) {
  const text = JSON.stringify(toolInput ?? null);
  return `${text.length.toString(RADIX)}.${fnv1a(text, FNV_OFFSET)}.${fnv1a(text, SECOND_SEED)}`;
}
