import { agentKeyOf } from "../domain/agent-key.js";
import { officeActionEvent } from "../domain/office-action-event.js";
import { createBriefSubagents } from "./brief-subagents.js";
import { withTestOutcome } from "./with-test-outcome.js";
import { withTestResult } from "../../work/application/with-test-result.js";

// Without a parser, a test run passes or fails by how its command ended and its counts stay unknown.
const NO_TEST_OUTPUT_PARSER = () => null;

export function createRecordActivity({ store, history, parseTestOutput = NO_TEST_OUTPUT_PARSER, now = Date.now }) {
  const briefs = createBriefSubagents({ store, history });

  // A failed tool shows in the entry of its call; only a failure whose call is gone from the history gets its own entry.
  function addToHistory({ agentKey, entry, outcome }) {
    const isSettled = outcome ? history.settle(agentKey, outcome.toolUseId, outcome.fields) : false;
    if (entry && !(isSettled && entry.kind === "error")) history.add(agentKey, entry);
  }

  function record(event, historyItem) {
    store.apply(withTestOutcome(withTestResult(event, parseTestOutput)));
    if (historyItem) addToHistory(historyItem);
    briefs.see(event);
  }

  function note(actor, described, noted) {
    store.apply(officeActionEvent(actor, described, now()));
    history.add(agentKeyOf(actor), { at: now(), kind: "note", detail: "", ...noted });
  }

  return { record, note };
}
