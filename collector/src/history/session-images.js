const IMAGE_LIMIT = 80;
// Screenshots come often and a pasted image can weigh megabytes: past this much base64 the oldest images go first.
const BYTES_LIMIT = 96 * 1024 * 1024;

// The images of your messages and of the agent's tools, in memory only like the rest of the history, the oldest dropped first.
export function createSessionImages({ newId }) {
  const images = new Map();
  let bytes = 0;

  function dropOldest() {
    const [oldestId, oldest] = images.entries().next().value;
    images.delete(oldestId);
    bytes -= oldest.data.length;
  }

  function add({ mediaType, data }) {
    const id = newId();
    images.set(id, { mediaType, data });
    bytes += data.length;
    while (images.size > IMAGE_LIMIT || (bytes > BYTES_LIMIT && images.size > 1)) dropOldest();
    return id;
  }

  return { add, get: (id) => images.get(id) ?? null };
}
