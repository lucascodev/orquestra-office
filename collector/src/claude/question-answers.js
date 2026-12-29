import { clip } from "../shared/text/clip.js";

const ANSWER_LIMIT = 1_000;

const isRecord = (value) => typeof value === "object" && value !== null && !Array.isArray(value);

// Claude Code answers a question keyed by its text; the history keeps the answers in the order the questions were asked,
// so they line up with the questions without repeating their text.
export function answersOf(toolResponse) {
  const answers = toolResponse?.answers;
  const questions = toolResponse?.questions;
  if (!isRecord(answers) || !Array.isArray(questions)) return null;
  return questions.map((item) => {
    const question = String(item?.question ?? "");
    return clip(Object.hasOwn(answers, question) ? answers[question] : "", ANSWER_LIMIT);
  });
}
