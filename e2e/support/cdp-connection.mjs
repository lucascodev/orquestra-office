/** The Chrome DevTools Protocol over one WebSocket: commands answered by id, events handed to whoever listens. */
export async function connectToBrowser(url) {
  const socket = new WebSocket(url);
  await new Promise((resolve, reject) => {
    socket.addEventListener("open", resolve, { once: true });
    socket.addEventListener("error", () => reject(new Error(`could not connect to the browser at ${url}`)), { once: true });
  });

  const waiting = new Map();
  const listeners = new Set();
  let lastId = 0;

  socket.addEventListener("message", ({ data }) => {
    const message = JSON.parse(data);
    if (message.id === undefined) {
      for (const listener of listeners) listener(message);
      return;
    }
    const answer = waiting.get(message.id);
    waiting.delete(message.id);
    if (message.error) answer?.reject(new Error(`${answer.method}: ${message.error.message}`));
    else answer?.resolve(message.result);
  });
  socket.addEventListener("close", () => {
    for (const { method, reject } of waiting.values()) reject(new Error(`${method}: the browser closed the connection`));
    waiting.clear();
  });

  function send(method, params = {}, sessionId = undefined) {
    const id = ++lastId;
    return new Promise((resolve, reject) => {
      waiting.set(id, { method, resolve, reject });
      socket.send(JSON.stringify({ id, method, params, sessionId }));
    });
  }

  return { send, onEvent: (listener) => listeners.add(listener), close: () => socket.close() };
}
