import { AGENT_SHEET_TEXT } from "../../data/text/pt-br/agent-sheet.js";
import { fillPhrase } from "../text/fill-phrase.js";
import { ownValueOf } from "../shared/own-value.js";

const NO_OUTBOX = {};

// Messages sent in the middle of a turn wait in the collector's outbox until the agent's turn ends.
export const queuedCountOf = (outbox, agentKey) => ownValueOf(outbox ?? NO_OUTBOX, agentKey) ?? 0;

export const queuedText = (count) => (count > 0 ? fillPhrase(AGENT_SHEET_TEXT.queued, { count }) : "");
