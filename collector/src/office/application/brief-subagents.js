import { agentKeyOf } from "../domain/agent-key.js";
import { DEFAULT_SUBAGENT_TYPE, DELEGATION_PHASE } from "../domain/delegation-constants.js";
import { createDelegations } from "../domain/delegations.js";

const BRIEF_KIND = "brief";
const NAMES_THE_AGENT = new Set([DELEGATION_PHASE.LAUNCHED, DELEGATION_PHASE.DELIVERED]);

// Links each Agent call of a coordinator to the subagent it started: the subagent gets its role and task, and its history
// opens with what it was asked to do.
export function createBriefSubagents({ store, history }) {
  const delegations = createDelegations();

  const hasBrief = (agentKey) => history.of(agentKey).some((entry) => entry.kind === BRIEF_KIND);

  function brief(actor, delegation, at) {
    const agentKey = store.briefSubagent(actor, delegation);
    if (!agentKey || !delegation.prompt || hasBrief(agentKey)) return;
    history.prepend(agentKey, { at, kind: BRIEF_KIND, subject: delegation.description || null, text: delegation.prompt, detail: "" });
  }

  function launched(event, delegation) {
    delegations.settle(event.sessionId, delegation.toolUseId);
    const actor = { ...event, agentId: delegation.agentId, agentType: delegation.agentType ?? DEFAULT_SUBAGENT_TYPE };
    brief(actor, delegation, event.at);
  }

  function started(event) {
    const claimed = delegations.claim(event.sessionId, event.agentType);
    if (claimed) brief(event, claimed, event.at);
  }

  function see(event) {
    if (!event?.sessionId) return;
    const { delegation } = event;
    if (delegation?.phase === DELEGATION_PHASE.REQUESTED) delegations.request(event.sessionId, delegation);
    else if (NAMES_THE_AGENT.has(delegation?.phase)) launched(event, delegation);
    else if (event.kind === "subagent-start") started(event);
  }

  return { see };
}
