const JSON_HEADERS = { "Content-Type": "application/json" };
const UNPAIRED_STATUS = 401;
const HTTP_NOT_FOUND = 404;

export class UnpairedError extends Error {
  constructor(isSecretMissing) {
    super("this browser is not paired with the office");
    this.name = "UnpairedError";
    this.isSecretMissing = isSecretMissing;
  }
}

const post = (url, body) => fetch(url, { method: "POST", headers: JSON_HEADERS, body: JSON.stringify(body) });

async function postJson(url, body) {
  return (await post(url, body)).ok;
}

async function unpairedErrorOf(response) {
  const body = await response.json().catch(() => ({}));
  return new UnpairedError(body?.isSecretMissing === true);
}

// A route the collector does not have means it is older than the page.
async function loadNewerList(url) {
  const response = await fetch(url, { cache: "no-store" });
  if (response.status === HTTP_NOT_FOUND) return { isCollectorOutdated: true };
  return response.ok ? response.json() : null;
}

export const officeApi = {
  async loadState() {
    const response = await fetch("/api/state", { cache: "no-store" });
    if (response.status === UNPAIRED_STATUS) throw await unpairedErrorOf(response);
    if (!response.ok) throw new Error(String(response.status));
    return response.json();
  },
  watchState({ onState, onError }) {
    const stream = new EventSource("/api/stream");
    stream.addEventListener("state", (event) => onState(JSON.parse(event.data)));
    stream.onerror = onError;
    return () => stream.close();
  },
  decide: (id, body) => postJson(`/api/decisions/${encodeURIComponent(id)}`, body),
  sendMessage: (agentKey, text) => postJson("/api/agents/message", { key: agentKey, text }),
  async uploadAttachment(file) {
    const response = await post("/api/attachments", file);
    return response.ok ? response.json() : null;
  },
  setTemplate: (projectKey, template) => postJson(`/api/projects/${encodeURIComponent(projectKey)}/template`, { template }),
  closeProject: (projectKey) => postJson(`/api/projects/${encodeURIComponent(projectKey)}/close`, {}),
  async loadHistory(agentKey) {
    const response = await fetch(`/api/agents/history?key=${encodeURIComponent(agentKey)}`, { cache: "no-store" });
    return response.ok ? (await response.json()).entries : [];
  },
  async loadPlan(agentKey) {
    const response = await fetch(`/api/agents/plan?key=${encodeURIComponent(agentKey)}`, { cache: "no-store" });
    if (!response.ok) throw new Error(String(response.status));
    return response.json();
  },
  // Null from a collector older than the journal: the page then has nothing to sum up.
  async loadJournal(since) {
    const response = await fetch(`/api/journal?since=${since}`, { cache: "no-store" });
    return response.ok ? (await response.json()).entries : null;
  },
  async loadChanges(agentKey) {
    const response = await fetch(`/api/agents/changes?key=${encodeURIComponent(agentKey)}`, { cache: "no-store" });
    if (!response.ok) throw new Error(String(response.status));
    return (await response.json()).files;
  },
  async loadMemory() {
    const response = await fetch("/api/memory", { cache: "no-store" });
    if (!response.ok) throw new Error(String(response.status));
    return response.json();
  },
  loadToolbox: () => loadNewerList("/api/toolbox"),
  loadLibrary: () => loadNewerList("/api/library"),
  async loadDoc(projectKey, path) {
    const response = await fetch(`/api/library/doc?project=${encodeURIComponent(projectKey)}&path=${encodeURIComponent(path)}`, { cache: "no-store" });
    return response.ok ? response.json() : null;
  },
  // Null, from a collector older than this search too, leaves the page with what it finds in the titles.
  async searchDocs(projectKey, query) {
    const response = await fetch(`/api/library/search?project=${encodeURIComponent(projectKey)}&q=${encodeURIComponent(query)}`, { cache: "no-store" });
    return response.ok ? (await response.json()).hits : null;
  },
  // The answer says why a note was refused: no title or text, a full memory, or a note that is gone.
  async saveNote(projectKey, note) {
    const response = await post(`/api/projects/${encodeURIComponent(projectKey)}/memory`, note);
    const body = await response.json().catch(() => ({}));
    return response.ok ? { note: body.note } : { error: body.error ?? String(response.status) };
  },
  forgetNote: (projectKey, id) => postJson(`/api/projects/${encodeURIComponent(projectKey)}/memory/${encodeURIComponent(id)}/forget`, {}),
  redeemPairing: (code, label) => postJson("/api/pairings/redeem", { code, label }),
  async pairDevice() {
    const response = await post("/api/pairings", {});
    return response.ok ? response.json() : null;
  },
  async listDevices() {
    const response = await fetch("/api/devices", { cache: "no-store" });
    return response.ok ? (await response.json()).devices : null;
  },
  revokeDevice: (id) => postJson(`/api/devices/${encodeURIComponent(id)}/revoke`, {}),
  async runnerTicket(nonce) {
    const response = await post("/api/runner-ticket", { nonce });
    return response.ok ? (await response.json()).ticket : null;
  },
};
