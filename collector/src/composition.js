import { createBootstrapPairing } from "./access/application/bootstrap-pairing.js";
import { randomUUID } from "node:crypto";
import { createReadAttachmentImage } from "./attachments/application/read-attachment-image.js";
import { createSaveAttachment } from "./attachments/application/save-attachment.js";
import { ATTACHMENT_KEEP_MS } from "./attachments/domain/attachment-rules.js";
import { createAttachmentsFolder } from "./attachments/infra/attachments-folder.js";
import { createIdentifyDevice } from "./access/application/identify-device.js";
import { createIssuePairingCode } from "./access/application/issue-pairing-code.js";
import { createRedeemPairing } from "./access/application/redeem-pairing.js";
import { createRevokeDevice } from "./access/application/revoke-device.js";
import { createBootstrapChallenges } from "./access/domain/bootstrap-challenges.js";
import { createDeviceSessions } from "./access/domain/device-sessions.js";
import { createLegacyHooksNotice } from "./access/domain/legacy-hooks-notice.js";
import { createPairingCodes } from "./access/domain/pairing-codes.js";
import { createDeviceSessionsFile } from "./access/infra/device-sessions-file.js";
import { createOfficeKey } from "./access/infra/office-key.js";
import { hashToken, newDeviceId, newPairingCode, newSessionToken } from "./access/infra/session-tokens.js";
import { createDecidePendingRequest } from "./control/application/decide-pending-request.js";
import { createDeliverQueuedMessages } from "./control/application/deliver-queued-messages.js";
import { createHoldPermission } from "./control/application/hold-permission.js";
import { createHoldQuestion } from "./control/application/hold-question.js";
import { createHoldRequest } from "./control/application/hold-request.js";
import { createSendMessageToAgent } from "./control/application/send-message-to-agent.js";
import { createOutbox } from "./control/domain/outbox.js";
import { createInboxPresence } from "./control/domain/inbox-presence.js";
import { createTakeInbox } from "./control/application/take-inbox.js";
import { createPendingDecisions } from "./control/domain/pending-decisions.js";
import { createReleaseDecidedElsewhere } from "./control/application/release-decided-elsewhere.js";
import { createClaudeMemory } from "./memory/application/claude-memory.js";
import { createForgetNote } from "./memory/application/forget-note.js";
import { createProjectMemory } from "./memory/application/project-memory.js";
import { createReadMemory } from "./memory/application/read-memory.js";
import { createSaveAgentNote, createSavePersonNote } from "./memory/application/save-note.js";
import { createMemoryBook } from "./memory/domain/memory-book.js";
import { createClaudeMemoryFolders } from "./memory/infra/claude-memory-folders.js";
import { createMemoryFile } from "./memory/infra/memory-file.js";
import { createMemoryRoutes } from "./http/memory-routes.js";
import { createReadChanges } from "./changes/application/read-changes.js";
import { createRecordChange } from "./changes/application/record-change.js";
import { createRecoverChanges } from "./changes/application/recover-changes.js";
import { createChangeBook } from "./changes/domain/change-book.js";
import { createChangeRoutes } from "./http/change-routes.js";
import { claudeTranscriptChanges } from "./claude/claude-file-change.js";
import { createClaudeNarrationSource } from "./claude/claude-narration-source.js";
import { createSessionHistory } from "./history/session-history.js";
import { createSessionImages } from "./history/session-images.js";
import { createEventStream } from "./http/event-stream.js";
import { createHookAuth } from "./http/hook-auth.js";
import { createHookRoutes } from "./http/hook-routes.js";
import { createOfficeApiRoutes } from "./http/office-api-routes.js";
import { createPairingRoutes } from "./http/pairing-routes.js";
import { createPanelAuth } from "./http/panel-auth.js";
import { createServer } from "./http/server.js";
import { runnerTicketMessage } from "./shared/auth/signed-message.js";
import { createPublicOfficeView } from "./office/application/public-office-view.js";
import { createRecordActivity } from "./office/application/record-activity.js";
import { createAgentHistory } from "./office/application/agent-history.js";
import { claudeTranscriptHistory } from "./claude/claude-transcript-history.js";
import { createTranscriptFile } from "./transcripts/infra/transcript-file.js";
import { sessionIdOfKey } from "./office/domain/agent-key.js";
import { createOfficeStore } from "./office/domain/office-store.js";
import { createOfficeStateFile } from "./office/infra/office-state-file.js";
import { createTranscriptTail } from "./transcripts/infra/transcript-tail.js";
import { createReadToolbox } from "./toolbox/application/read-toolbox.js";
import { createRecordToolbox } from "./toolbox/application/record-toolbox.js";
import { createToolboxBook } from "./toolbox/domain/toolbox-book.js";
import { createToolboxFile } from "./toolbox/infra/toolbox-file.js";
import { createToolboxRoutes } from "./http/toolbox-routes.js";
import { createReadLibrary } from "./library/application/read-library.js";
import { createRecordDocs } from "./library/application/record-docs.js";
import { createLibraryBook } from "./library/domain/library-book.js";
import { createLibraryFile } from "./library/infra/library-file.js";
import { createLibraryRoutes } from "./http/library-routes.js";
import { parseTestOutput } from "./work/domain/test-output.js";

const SWEEP_INTERVAL_MS = 30_000;

export function createOffice({ webDir, dataDir = null, holdMs, allowedHosts = [], localName = null, secretFile = null, transcriptsDir = null, attachmentsDir = null, attachmentsHostDir = null }) {
  const stateFile = dataDir ? createOfficeStateFile(dataDir) : null;
  const store = createOfficeStore(stateFile?.load());
  if (stateFile) store.onChange(() => stateFile.scheduleSave(store.snapshot()));
  const memoryFile = dataDir ? createMemoryFile(dataDir) : null;
  const memoryBook = createMemoryBook({ saved: memoryFile?.load() });
  if (memoryFile) memoryBook.onChange(() => memoryFile.scheduleSave(memoryBook.snapshot()));
  const claudeMemory = createClaudeMemory({ readFolders: createClaudeMemoryFolders({ rootDir: transcriptsDir }), knownProjectKeys: store.projectKeys });
  const projectMemory = createProjectMemory({ book: memoryBook, claudeMemory });
  // What was read before keeps being shown when the folders cannot be read.
  const refreshMemory = () => claudeMemory.refresh().catch((error) => console.error("reading Claude Code's memory failed:", error));
  const memoryRoutes = createMemoryRoutes({
    refresh: refreshMemory,
    readMemory: createReadMemory({ book: memoryBook, memory: projectMemory, projectNameOf: store.projectNameOf }),
    saveAgentNote: createSaveAgentNote({ book: memoryBook }),
    savePersonNote: createSavePersonNote({ book: memoryBook }),
    forgetNote: createForgetNote({ book: memoryBook }),
  });

  const toolboxFile = dataDir ? createToolboxFile(dataDir) : null;
  const toolboxBook = createToolboxBook({ saved: toolboxFile?.load() });
  if (toolboxFile) toolboxBook.onChange(() => toolboxFile.scheduleSave(toolboxBook.snapshot()));
  const isOpenRoom = (projectKey) => store.projectNameOf(projectKey) !== null;
  const toolboxRoutes = createToolboxRoutes({
    recordToolbox: createRecordToolbox({ book: toolboxBook, isOpenRoom }),
    readToolbox: createReadToolbox({ book: toolboxBook, projectNameOf: store.projectNameOf }),
  });

  const libraryFile = dataDir ? createLibraryFile(dataDir) : null;
  const libraryBook = createLibraryBook({ saved: libraryFile?.load() });
  if (libraryFile) libraryBook.onChange(() => libraryFile.scheduleSave(libraryBook.snapshot()));
  const libraryRoutes = createLibraryRoutes({
    recordDocs: createRecordDocs({ book: libraryBook, isOpenRoom }),
    readLibrary: createReadLibrary({ book: libraryBook, projectNameOf: store.projectNameOf }),
  });

  const readTranscript = createTranscriptFile({ rootDir: transcriptsDir });
  const changeBook = createChangeBook();
  const recoverChanges = createRecoverChanges({
    book: changeBook, findAgent: store.findAgent, readTranscript, changesFromTranscript: claudeTranscriptChanges, projectRootOf: (agentKey) => store.projectKeyOfSession(sessionIdOfKey(agentKey)),
  });
  const readChanges = createReadChanges({ book: changeBook, findAgent: store.findAgent, recoverChanges });

  const decisions = createPendingDecisions({ holdMs });
  const outbox = createOutbox();
  const inboxPresence = createInboxPresence();
  const history = createSessionHistory();
  const images = createSessionImages({ newId: randomUUID });
  const officeKey = createOfficeKey({ secretFile });
  const legacyHooks = createLegacyHooksNotice();
  const security = () => ({ legacyHooksSeenAt: legacyHooks.seenAt(), isSecretMissing: officeKey.isMissing() });
  const officeView = createPublicOfficeView({ store, decisions, outbox, security, inboxPresence, memory: projectMemory, library: libraryBook, changes: readChanges });
  const stream = createEventStream({
    snapshot: () => {
      applyCurrentKey();
      return officeView();
    },
    sources: [store, decisions, outbox, legacyHooks, inboxPresence, projectMemory, libraryBook, changeBook],
  });

  const devicesFile = dataDir ? createDeviceSessionsFile(dataDir) : null;
  const deviceSessions = createDeviceSessions({ saved: devicesFile?.load(), keyId: officeKey.keyId(), newId: newDeviceId });
  if (devicesFile) deviceSessions.onChange(() => devicesFile.save(deviceSessions.snapshot()));
  deviceSessions.onChange(() => stream.keepDevices(new Set(deviceSessions.list().map((device) => device.id))));
  // A rotated secret is noticed on the next read of the key; checking it here too means a page paired under the old key
  // gets no further frame and stops holding requests the moment one arrives, not on the next sweep. A missing secret drops
  // nobody: it may be mid-rotation.
  function applyCurrentKey() {
    const keyId = officeKey.keyId();
    if (keyId) deviceSessions.useKey(keyId);
  }
  const pairingCodes = createPairingCodes({ newCode: newPairingCode });
  const bootstrapChallenges = createBootstrapChallenges({ newChallenge: newPairingCode });
  const issuePairingCode = createIssuePairingCode({ pairingCodes, lanHosts: allowedHosts });
  const currentKeyId = () => officeKey.keyId();
  const hookAuth = createHookAuth({ officeKey });
  const panelAuth = createPanelAuth({
    identifyDevice: createIdentifyDevice({ deviceSessions, hashToken, currentKeyId }),
    isSecretMissing: () => officeKey.isMissing(),
  });

  const activity = createRecordActivity({ store, history, images, parseTestOutput });
  const hasViewers = () => {
    applyCurrentKey();
    return stream.viewerCount() > 0;
  };
  const holdRequest = createHoldRequest({ decisions, hasViewers });
  const hookRoutes = createHookRoutes({
    store,
    activity,
    holdPermission: createHoldPermission({ holdRequest, activity }),
    holdQuestion: createHoldQuestion({ holdRequest, activity }),
    deliverQueuedMessages: createDeliverQueuedMessages({ store, outbox }),
    takeInbox: createTakeInbox({ outbox, presence: inboxPresence }),
    releaseDecidedElsewhere: createReleaseDecidedElsewhere({ decisions }),
    recordChange: createRecordChange({ book: changeBook, recoverChanges }),
    moreActivity: { ...toolboxRoutes.activity, ...libraryRoutes.activity },
    moreSigned: memoryRoutes.signed,
    modRoutes: memoryRoutes.mod,
    hookAuth,
    legacyHooks,
    narrationOf: createClaudeNarrationSource({ readNewLines: createTranscriptTail({ rootDir: transcriptsDir }).newLinesOf }),
  });
  const attachmentsFolder = attachmentsDir ? createAttachmentsFolder({ dir: attachmentsDir }) : null;
  const officeApi = createOfficeApiRoutes({
    store,
    history,
    images,
    readAttachmentImage: createReadAttachmentImage({ folder: attachmentsFolder }),
    stream,
    officeView,
    decidePendingRequest: createDecidePendingRequest({ decisions }),
    sendMessageToAgent: createSendMessageToAgent({ store, outbox, history }),
    saveAttachment: createSaveAttachment({ folder: attachmentsFolder, hostDir: attachmentsHostDir }),
    panelAuth,
    signRunnerTicket: (nonce) => officeKey.sign(runnerTicketMessage(nonce)),
    memory: memoryRoutes.panel,
    toolbox: toolboxRoutes.panel,
    library: libraryRoutes.panel,
    changes: createChangeRoutes({ readChanges }).panel,
    historyOf: createAgentHistory({ history, findAgent: store.findAgent, readTranscript, entriesFromTranscript: claudeTranscriptHistory }),
  });
  const pairingRoutes = createPairingRoutes({
    hookAuth,
    panelAuth,
    issueBootstrapChallenge: () => bootstrapChallenges.issue(),
    bootstrapPairing: createBootstrapPairing({ bootstrapChallenges, issuePairingCode, localName }),
    issuePairingCode,
    redeemPairing: createRedeemPairing({ pairingCodes, deviceSessions, newSessionToken, hashToken, currentKeyId }),
    revokeDevice: createRevokeDevice({ deviceSessions }),
    listDevices: () => deviceSessions.list(),
  });
  const server = createServer({ allowedHosts: localName ? [...allowedHosts, localName] : allowedHosts, webDir, hookRoutes, pairingRoutes, officeApi });

  let sweepTimer = null;

  // A sweep that throws inside the timer would take the whole collector down with it.
  function sweepSafely() {
    try {
      store.sweep(Date.now());
      legacyHooks.sweep();
      applyCurrentKey();
      attachmentsFolder?.removeOlderThan(Date.now() - ATTACHMENT_KEEP_MS);
      inboxPresence.sweep();
      refreshMemory();
    } catch (error) {
      console.error("office sweep failed:", error);
    }
  }

  // Without this, the counts of a session already open would only come back with its next edit.
  function recoverOpenAgentsChanges() {
    const agents = Object.values(store.snapshot().projects).flatMap((project) => Object.values(project.agents));
    try {
      agents.filter(({ endedAt }) => !endedAt).forEach(({ key }) => recoverChanges(key));
    } catch (error) {
      console.error("reading earlier changes failed:", error);
    }
  }

  function startSweep() {
    refreshMemory();
    recoverOpenAgentsChanges();
    sweepTimer = setInterval(sweepSafely, SWEEP_INTERVAL_MS);
  }

  function stop() {
    clearInterval(sweepTimer);
    stateFile?.saveNow(store.snapshot());
    memoryFile?.saveNow(memoryBook.snapshot());
    toolboxFile?.saveNow(toolboxBook.snapshot());
    libraryFile?.saveNow(libraryBook.snapshot());
  }

  return { server, store, decisions, officeView, isSecretMissing: () => officeKey.isMissing(), startSweep, stop };
}
