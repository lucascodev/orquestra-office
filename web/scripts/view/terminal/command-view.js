import { LINE_PREVIEWS } from "../../data/terminal-previews.js";
import { HISTORY_TEXT } from "../../data/text/pt-br/terminal-history.js";
import { fileOutputOf } from "../../domain/terminal/file-output.js";
import { linesOf } from "../../domain/terminal/line-preview.js";
import { isDiffOutput, outputLinesOf } from "../../domain/terminal/output-lines.js";
import { shellScriptsOf } from "../../domain/terminal/shell-scripts.js";
import { formatShellSteps } from "../../domain/terminal/shell-steps.js";
import { shellSummaryOf } from "../../domain/terminal/shell-summary.js";
import { TOKEN, shellTokensOf } from "../../domain/terminal/shell-tokens.js";
import { shortPaths } from "../../domain/terminal/short-paths.js";
import { countPhrase } from "../../domain/text/count-phrase.js";
import { esc } from "../shared/escape-html.js";
import { highlight } from "../shared/highlight-code.js";
import { copyButton, renderNumberedLines } from "./code-lines.js";
import { splitHighlightedLines } from "./highlighted-lines.js";
import { clampedLines } from "./line-clamp.js";

const renderToken = ({ kind, text }) => (kind === TOKEN.TEXT ? esc(text) : `<span class="sh-${kind}">${esc(text)}</span>`);

// The command one step per line after a prompt that names the folder it ran in; copying still gives what the agent typed.
function renderCommandLines(command, folder, steps, key) {
  const shown = shortPaths(steps.length ? formatShellSteps(steps) : command);
  const prompt = `<span class="prompt-dir">${folder ? `${esc(folder)} ` : ""}$</span> `;
  const lines = splitHighlightedLines(shellTokensOf(shown).map(renderToken).join("")).map((html, index) => `<span class="line">${index === 0 ? prompt : ""}${html}</span>`);
  return `<div class="card-part shell-command" data-raw="${esc(command)}">${copyButton()}${clampedLines(lines, LINE_PREVIEWS.command, { key: `${key}:command` })}</div>`;
}

// A file or a script written inside the command, apart from it and in the colors of its own language.
function renderScript({ name, language, text }, key) {
  const head = `<div class="script-head"><span class="script-name">${esc(name)}</span><span>${esc(countPhrase(HISTORY_TEXT.scriptLines, linesOf(text).length))}</span></div>`;
  return `<div class="card-part code" data-raw="${esc(text)}">${head}${copyButton()}${renderNumberedLines(text, language, LINE_PREVIEWS.script, key)}</div>`;
}

export function renderCommand(command, key) {
  const { folder, steps } = shellSummaryOf(command);
  const scripts = shellScriptsOf(steps).filter(({ text }) => text).map((script, index) => renderScript(script, `${key}:script-${index}`));
  return `${renderCommandLines(command, folder, steps, key)}${scripts.join("")}`;
}

const renderGap = (gap) => `<span class="out-line out-gap">${esc(countPhrase(HISTORY_TEXT.skippedLines, gap))}</span>`;

const renderOutputLine = (line) => {
  if (line.gap) return renderGap(line.gap);
  return line.tone ? `<span class="out-line" data-tone="${line.tone}">${esc(line.text)}</span>` : `<span class="out-line">${esc(line.text)}</span>`;
};

// What a file has inside, in the colors of its language as in an editor.
function renderFileOutput(lines, language, key) {
  const code = splitHighlightedLines(highlight(lines.filter(({ gap }) => !gap).map(({ text }) => text).join("\n"), language));
  const rows = lines.map(({ gap }) => (gap ? renderGap(gap) : `<span class="line">${code.shift()}</span>`));
  return clampedLines(rows, LINE_PREVIEWS.fileOutput, { key, className: "is-code hljs" });
}

function outputPreviewOf(entry, file) {
  if (isDiffOutput(entry.detail)) return LINE_PREVIEWS.diffOutput;
  if (file) return LINE_PREVIEWS.fileOutput;
  return entry.exitCode ? LINE_PREVIEWS.failedOutput : LINE_PREVIEWS.output;
}

function renderOutputLines(entry, key) {
  const lines = outputLinesOf(entry);
  const file = entry.exitCode ? null : fileOutputOf(entry.detail);
  if (file?.language) return renderFileOutput(lines, file.language, key);
  return clampedLines(lines.map(renderOutputLine), outputPreviewOf(entry, file), { key });
}

// A command left running in the background has no output yet: it says so instead of looking like one that printed nothing.
export function renderOutput(entry, key) {
  const empty = entry.isBackground ? HISTORY_TEXT.background : HISTORY_TEXT.noOutput;
  const shown = entry.output ? renderOutputLines(entry, `${key}:output`) : `<pre class="lines muted">${empty}</pre>`;
  return `<div class="card-part output">${shown}</div>`;
}
