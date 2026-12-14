import { AGENT_ACTION } from "../../office/domain/agent-actions.js";
import { toolInputKeyOf } from "../../shared/claude/tool-input-key.js";
import { TOOL_SUMMARY } from "../../shared/claude/tool-summary-ids.js";
import { ENTRY_TEXT } from "../../shared/terminal/entry-text-ids.js";

const QUESTION_TOOL = "AskUserQuestion";
const QUESTION_REQUEST = Object.freeze({ kind: "question", toolName: QUESTION_TOOL, summaryId: TOOL_SUMMARY.ASK_QUESTION, subject: null, detail: "" });
const ANSWERED = Object.freeze({ actionId: AGENT_ACTION.QUESTION_ANSWERED });

export function createHoldQuestion({ holdRequest, activity }) {
  return async function holdQuestion({ actor, questions, toolInput = null, onAbort }) {
    if (questions.length === 0) return null;
    const tags = { toolName: QUESTION_TOOL, inputKey: toolInputKeyOf(toolInput) };
    const answer = await holdRequest(actor, { ...QUESTION_REQUEST, questions }, onAbort, tags);
    if (!answer) return null;
    activity.note(actor, ANSWERED, { textId: ENTRY_TEXT.QUESTION_ANSWERED, answers: Object.values(answer.answers) });
    return answer;
  };
}
