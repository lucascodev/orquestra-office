import { isRecord } from "../shared/is-record.js";

// Claude Code joins the options picked in a multiple choice with this, as the office does when it answers.
const ANSWER_SEPARATOR = ", ";
const QUESTION_TOOL = "AskUserQuestion";

const textOf = (value) => (typeof value === "string" ? value : "");
const listOf = (value) => (Array.isArray(value) ? value.filter(isRecord) : []);

function pickedLabelsOf(answer, isMultiSelect) {
  if (!answer) return new Set();
  return new Set(isMultiSelect ? [answer, ...answer.split(ANSWER_SEPARATOR)] : [answer]);
}

function askedQuestionOf(item, answer) {
  const isMultiSelect = item.multiSelect === true;
  const picked = pickedLabelsOf(answer, isMultiSelect);
  const options = listOf(item.options).map((option) => {
    const label = textOf(option.label);
    return { label, description: textOf(option.description), isPicked: picked.has(label) };
  });
  return {
    header: textOf(item.header),
    question: textOf(item.question),
    isMultiSelect,
    options,
    answer,
    isOwnAnswer: answer !== "" && !options.some((option) => option.isPicked),
  };
}

function questionsInDetail(detail) {
  try {
    return JSON.parse(detail)?.questions;
  } catch {
    return null;
  }
}

// A history kept before the collector sent the questions apart has them only in the raw input, which may have been cut.
function questionsOf(entry) {
  if (Array.isArray(entry?.questions)) return entry.questions;
  const old = entry?.toolName === QUESTION_TOOL && typeof entry.detail === "string" ? questionsInDetail(entry.detail) : null;
  return Array.isArray(old) ? old : [];
}

// Each question an agent asked, with the answer it got lined up by position and the options that answer picked.
export function askedQuestionsOf(entry) {
  const answers = Array.isArray(entry?.answers) ? entry.answers : [];
  return questionsOf(entry).flatMap((item, index) => (isRecord(item) ? [askedQuestionOf(item, textOf(answers[index]))] : []));
}

export const hasAskedQuestions = (entry) => listOf(questionsOf(entry)).length > 0;
