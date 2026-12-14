const IMAGE_LIMIT = 80;

// The images of your messages, in memory only like the rest of the history, the oldest dropped first.
export function createSessionImages({ newId }) {
  const images = new Map();

  function add({ mediaType, data }) {
    const id = newId();
    images.set(id, { mediaType, data });
    if (images.size > IMAGE_LIMIT) images.delete(images.keys().next().value);
    return id;
  }

  return { add, get: (id) => images.get(id) ?? null };
}
