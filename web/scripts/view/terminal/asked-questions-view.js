import { HISTORY_TEXT } from "../../data/text/pt-br/terminal-history.js";
import { askedQuestionsOf } from "../../domain/terminal/asked-questions.js";
import { fillPhrase } from "../../domain/text/fill-phrase.js";
import { esc } from "../shared/escape-html.js";
import { shownQuestion } from "../shared/shown-question.js";

const PICKED_MARK = "✓";

function renderOption(option, index) {
  const mark = option.isPicked ? `<span class="asked-mark" role="img" aria-label="${esc(HISTORY_TEXT.picked)}">${PICKED_MARK}</span>` : "";
  return `<li class="asked-option"${option.isPicked ? " data-picked" : ""}><span class="asked-number">${index + 1}.</span>
    <span class="asked-text"><b>${esc(option.label)}</b>${option.description ? `<span>${esc(option.description)}</span>` : ""}</span>${mark}</li>`;
}

// An answer that names an option shows as that option's mark; one typed instead shows under the options.
const renderOwnAnswer = (asked) => (asked.isOwnAnswer ? `<p class="asked-answer">${esc(fillPhrase(HISTORY_TEXT.ownAnswer, { answer: asked.answer }))}</p>` : "");

function renderQuestion(asked) {
  const header = asked.header ? `<span class="badge">${esc(asked.header)}</span>` : "";
  const multi = asked.isMultiSelect ? `<span class="asked-multi">${HISTORY_TEXT.multiSelect}</span>` : "";
  return `<div class="asked">
    <p class="asked-question">${header}<span>${esc(shownQuestion(asked.question))}</span>${multi}</p>
    <ol class="asked-options">${asked.options.map(renderOption).join("")}</ol>${renderOwnAnswer(asked)}
  </div>`;
}

// What an agent asked, read-only as the editor shows it: each question, its options, and the one picked once answered.
export const renderAskedQuestions = (entry) => `<div class="card-part asked-questions">${askedQuestionsOf(entry).map(renderQuestion).join("")}</div>`;
