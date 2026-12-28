import { liveAgentsOf, liveOptionsOf, liveSessionOf } from "../domain/office/live-sessions.js";

const NO_MEMORY = Object.freeze({ counts: {}, version: 0 });
const NO_LIBRARY = Object.freeze({ counts: {} });
// A collector older than this page tells nothing about changes.
const NO_CHANGES = Object.freeze({});

export function createDataSource(onState) {
  let backend = null;
  let sessions = [];

  const liveSessionFor = (agentKey) => liveSessionOf(sessions, agentKey);

  function publish({ mode, office, runner }) {
    sessions = runner.sessions;
    onState({
      mode, projects: { ...office.projects }, pending: office.pending ?? [], outbox: office.outbox ?? {}, inbox: office.inbox ?? [], usage: office.usage ?? null,
      accounts: office.accounts ?? null, timeline: office.timeline ?? null, generatedAt: office.generatedAt ?? null, security: office.security ?? null,
      memory: office.memory ?? NO_MEMORY,
      library: office.library ?? NO_LIBRARY,
      changes: office.changes ?? NO_CHANGES,
      runner: { isAvailable: runner.isAvailable, liveAgents: liveAgentsOf(runner.sessions), liveOptions: liveOptionsOf(runner.sessions) },
    });
  }

  // Without a collector the page falls back to the demo: a backend that cannot connect gives way to the next one.
  async function start(backends) {
    for (const candidate of backends) {
      backend = candidate;
      if (await candidate.start(publish)) return;
    }
  }

  const sendMessage = async (agentKey, text) => backend.sendMessage(agentKey, text, liveSessionFor(agentKey));

  function watchTerminal(agent, handlers) {
    const session = liveSessionFor(agent.key);
    if (!session) return () => {};
    return backend.watchTerminal(agent, session, handlers);
  }

  const onLiveSession = (action) => async (agentKey) => {
    const session = liveSessionFor(agentKey);
    return Boolean(session) && action(session);
  };

  return {
    start,
    setTemplate: async (projectKey, template) => backend.setTemplate(projectKey, template),
    decide: async (requestId, body) => backend.decide(requestId, body),
    sendMessage,
    uploadAttachment: async (file) => backend.uploadAttachment(file),
    loadHistory: async (agent) => backend.loadHistory(agent),
    loadPlan: async (agent) => backend.loadPlan(agent),
    loadJournal: async (since) => backend.loadJournal(since),
    loadChanges: async (agent) => backend.loadChanges(agent),
    closeProject: async (projectKey) => backend.closeProject(projectKey),
    openSession: async (cwd, prompt, resume) => backend.openSession(cwd, prompt, resume),
    loadRecentSessions: async (cwd) => backend.loadRecentSessions(cwd),
    watchTerminal,
    interruptSession: onLiveSession((session) => backend.interruptSession(session)),
    stopSession: onLiveSession((session) => backend.stopSession(session)),
    setSessionOption: async (agentKey, option, value) => {
      const session = liveSessionFor(agentKey);
      return Boolean(session) && backend.setSessionOption(session, option, value);
    },
    loadMemory: async () => backend.loadMemory(),
    saveNote: async (projectKey, note) => backend.saveNote(projectKey, note),
    forgetNote: async (projectKey, id) => backend.forgetNote(projectKey, id),
    loadToolbox: async () => backend.loadToolbox(),
    loadLibrary: async () => backend.loadLibrary(),
    loadDoc: async (projectKey, path) => backend.loadDoc(projectKey, path),
    searchDocs: async (projectKey, query) => backend.searchDocs(projectKey, query),
    listPlugins: async (query) => backend.listPlugins(query),
    installPlugin: async (pluginId) => backend.installPlugin(pluginId),
    setPluginEnabled: async (pluginId, isEnabled) => backend.setPluginEnabled(pluginId, isEnabled),
    addMarketplace: async (source) => backend.addMarketplace(source),
    listDevices: async () => backend.listDevices(),
    pairDevice: async () => backend.pairDevice(),
    revokeDevice: async (id) => backend.revokeDevice(id),
  };
}
