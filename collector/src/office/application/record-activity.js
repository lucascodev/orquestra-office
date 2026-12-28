import { agentKeyOf } from "../domain/agent-key.js";
import { DELEGATION_PHASE } from "../domain/delegation-constants.js";
import { officeActionEvent } from "../domain/office-action-event.js";
import { subagentStopEvent } from "../domain/subagent-stop-event.js";
import { createBriefSubagents } from "./brief-subagents.js";
import { withTestOutcome } from "./with-test-outcome.js";
import { withTestResult } from "../../work/application/with-test-result.js";
import { redactSecrets } from "../../work/domain/values/redact-secrets.js";

// Without a parser, a test run passes or fails by how its command ended and its counts stay unknown.
const NO_TEST_OUTPUT_PARSER = () => null;
const REPLY = "reply";
const NARRATION = "narration";
const PROMPT = "prompt";
const COMPARED_LENGTH = 500;

// The transcript keeps the text masked and the reply arrives as typed, so both are compared masked and by their start.
const comparable = (text) => redactSecrets(String(text ?? "").trim()).slice(0, COMPARED_LENGTH);

export function createRecordActivity({ store, history, images = null, parseTestOutput = NO_TEST_OUTPUT_PARSER, now = Date.now }) {
  const briefs = createBriefSubagents({ store, history });

  // A failed tool shows in the entry of its call; only a failure whose call is gone from the history gets its own entry.
  function addToHistory({ agentKey, entry, outcome }) {
    const isSettled = outcome ? history.settle(agentKey, outcome.toolUseId, outcome.fields) : false;
    if (entry && !(isSettled && entry.kind === "error")) history.add(agentKey, entry);
  }

  // What the agent said between tools goes in before the entry of the hook that brought it, which happened after.
  function addNarration({ agentKey, entries }, historyItem) {
    const reply = historyItem?.entry?.kind === REPLY ? comparable(historyItem.entry.text) : null;
    const isReply = (entry) => reply !== null && entry.kind === NARRATION && comparable(entry.text) === reply;
    for (const entry of entries) if (!isReply(entry)) history.addInOrder(agentKey, entry);
    if (reply !== null) history.removeLastIf(historyItem.agentKey, isReply);
  }

  // The transcript line of a prompt can come before or after its hook, so the images go to the prompt with the same text.
  function attachPromptImages({ agentKey, promptImages = [] }) {
    if (!images) return;
    for (const { text, images: pictures } of promptImages) {
      const isThatPrompt = (entry) => entry.kind === PROMPT && !entry.images && comparable(entry.text) === comparable(text);
      history.updateLast(agentKey, isThatPrompt, () => ({ images: pictures.map(images.add) }));
    }
  }

  // A screenshot or an image a tool read shows in the entry of the call that gave it back.
  function attachToolImages({ agentKey, toolImages = [] }) {
    if (!images) return;
    for (const { toolUseId, images: pictures } of toolImages) {
      const isThatCall = (entry) => entry.toolUseId === toolUseId && !entry.images;
      history.updateLast(agentKey, isThatCall, () => ({ images: pictures.map(images.add) }));
    }
  }

  // Some subagents, such as the one that reads web pages for the coordinator, send no end of their own: the call that
  // waited for one coming back is then the only word that it delivered.
  function endDelivered(event) {
    const delegation = event?.delegation;
    if (delegation?.phase !== DELEGATION_PHASE.DELIVERED) return;
    store.apply(subagentStopEvent({ source: event.source, sessionId: event.sessionId, agentId: delegation.agentId, cwd: event.cwd, projectRoot: event.projectRoot }, event.at));
  }

  function record(event, historyItem, narration = null) {
    store.apply(withTestOutcome(withTestResult(event, parseTestOutput)));
    if (narration) addNarration(narration, historyItem);
    if (historyItem) addToHistory(historyItem);
    if (narration) {
      attachPromptImages(narration);
      attachToolImages(narration);
    }
    briefs.see(event);
    endDelivered(event);
  }

  function note(actor, described, noted) {
    store.apply(officeActionEvent(actor, described, now()));
    history.add(agentKeyOf(actor), { at: now(), kind: "note", detail: "", ...noted });
  }

  return { record, note };
}
