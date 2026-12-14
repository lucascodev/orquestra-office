import { HISTORY_TEXT } from "../../data/text/pt-br/terminal-history.js";
import { isImageName } from "../../domain/composer/attachment-check.js";
import { splitAttachments } from "../../domain/composer/attachment-message.js";
import { ownValueOf } from "../../domain/shared/own-value.js";
import { BLOCK, TOOL_STATE } from "../../domain/terminal/history-block-kinds.js";
import { splitFrontMatter } from "../../domain/terminal/front-matter.js";
import { formatShellSteps } from "../../domain/terminal/shell-steps.js";
import { shellSummaryOf } from "../../domain/terminal/shell-summary.js";
import { COMMAND_INTENTS } from "../../data/text/pt-br/command-intents.js";
import { outputToneOf } from "../../domain/terminal/output-tone.js";
import { historyBlocks, readCountsOf } from "../../domain/terminal/history-blocks.js";
import { terminalEntryText } from "../../domain/terminal/terminal-entry-text.js";
import { describeToolEntry, diffLines, isClippedDetail } from "../../domain/terminal/terminal-format.js";
import { textPreviewOf } from "../../domain/terminal/text-preview.js";
import { countPhrase } from "../../domain/text/count-phrase.js";
import { fillPhrase } from "../../domain/text/fill-phrase.js";
import { esc } from "../shared/escape-html.js";
import { ago, clockTime } from "../shared/format.js";
import { codeBlock, highlight, renderMarkdown } from "./terminal-markdown.js";

const DIFF_SIGNS = { add: "+", del: "−", same: " " };
const STATE_GLYPHS = { [TOOL_STATE.OK]: "✓", [TOOL_STATE.FAILED]: "✗", [TOOL_STATE.RUNNING]: "", [TOOL_STATE.UNKNOWN]: "" };
const SHELL_KIND = "shell";
const READ_KIND = "read";
const READ_COUNT_SEPARATOR = " · ";
const MESSAGE_KIND = "message";
const NO_COLLEAGUES = () => null;

const stamp = (at) => (at ? `<time class="stamp" datetime="${new Date(at).toISOString()}">${clockTime(at)}</time>` : "");
const entryKeyOf = (entry) => entry.toolUseId ?? `${entry.kind}-${entry.at ?? ""}`;

function renderDiff(detail) {
  const rows = diffLines(detail).map((line) => `<span class="diff-line ${line.kind}"><span class="diff-sign" aria-hidden="true">${DIFF_SIGNS[line.kind]}</span>${esc(line.text)}</span>`);
  return `<pre class="diff">${rows.join("")}</pre>`;
}

// The command one step per line, under a head that names the folder it ran in; copying still gives what the agent typed.
function renderCommand(command) {
  const { folder, steps } = shellSummaryOf(command);
  const shown = steps.length ? formatShellSteps(steps) : String(command);
  const where = folder ? `<span class="code-where">${esc(fillPhrase(HISTORY_TEXT.inFolder, { folder }))}</span>` : "";
  return `<div class="code-block command" data-raw="${esc(command)}">
    <div class="code-head"><span>${HISTORY_TEXT.command}${where}</span><button type="button" class="copy-btn" data-copy>${HISTORY_TEXT.copy}</button></div>
    <pre><code class="hljs">${highlight(shown, "bash")}</code></pre>
  </div>`;
}

const renderOutputLine = (line) => {
  const tone = outputToneOf(line);
  return tone ? `<span class="out-line" data-tone="${tone}">${esc(line)}</span>` : `<span class="out-line">${esc(line)}</span>`;
};

function renderOutput(entry, state) {
  const code = Number.isInteger(entry.exitCode) && entry.exitCode !== 0 ? `<span class="code-exit">${esc(fillPhrase(HISTORY_TEXT.exitCode, { code: entry.exitCode }))}</span>` : "";
  const lines = entry.output ? entry.output.split("\n").map(renderOutputLine).join("") : `<span class="muted">${HISTORY_TEXT.noOutput}</span>`;
  return `<div class="code-block output" data-state="${state}">
    <div class="code-head"><span>${HISTORY_TEXT.outputTail}</span>${code}</div>
    <pre class="plain">${lines}</pre>
  </div>`;
}

function renderFields(fields) {
  if (fields.length === 0) return "";
  const rows = fields.map(({ key, value }) => `<dt>${esc(key)}</dt><dd>${esc(value)}</dd>`).join("");
  return `<dl class="doc-fields">${rows}</dl>`;
}

// A Markdown file the agent wrote reads as the document it is, with its raw text one click away.
function renderDocument(detail, language) {
  const { fields, body } = splitFrontMatter(detail);
  return `<div class="doc-preview">
    <div class="code-head"><span>${HISTORY_TEXT.preview}</span></div>
    ${renderFields(fields)}<div class="md">${renderMarkdown(body)}</div>
    ${isClippedDetail(detail) ? `<p class="doc-clipped">${HISTORY_TEXT.clipped}</p>` : ""}
  </div>
  <details class="doc-source"><summary>${HISTORY_TEXT.source}</summary>${codeBlock(detail, language)}</details>`;
}

const DETAIL_RENDERERS = {
  document: renderDocument,
  diff: (detail) => renderDiff(detail),
  command: (detail) => renderCommand(detail),
  code: (detail, language) => codeBlock(detail, language),
  text: (detail) => `<pre class="plain">${esc(detail)}</pre>`,
};

function renderState(state) {
  const label = HISTORY_TEXT.toolStates[state];
  return `<span class="tool-state" data-state="${state}" title="${esc(label)}" aria-label="${esc(label)}">${STATE_GLYPHS[state]}</span>`;
}

// A command without a description is shown by what it runs; with one, the description leads and the command follows.
function shellExtrasOf({ folder, scriptLineCount, otherStepCount, otherPrograms }) {
  const steps = otherStepCount ? `${countPhrase(HISTORY_TEXT.moreSteps, otherStepCount)}: ${otherPrograms.join(", ")}` : "";
  return [
    scriptLineCount === null ? "" : countPhrase(HISTORY_TEXT.script, scriptLineCount),
    steps,
    folder ? fillPhrase(HISTORY_TEXT.inFolder, { folder }) : "",
  ].filter(Boolean).join(" · ");
}

// The agent's own description leads when it wrote one; otherwise what the command does, in words, when it is known.
function shellRowOf(entry, tool) {
  const shell = shellSummaryOf(entry.detail);
  const extras = shellExtrasOf(shell);
  const phrase = shell.intent ? ownValueOf(COMMAND_INTENTS, shell.intent.intentId) : undefined;
  const lead = entry.subject ? tool.summary : phrase && fillPhrase(phrase, { subject: shell.intent.subject });
  if (lead) return { summary: lead, secondary: [shell.headline, extras].filter(Boolean).join(" · "), isCode: false };
  return { summary: shell.headline || tool.summary, secondary: extras, isCode: Boolean(shell.headline) };
}

// Who another agent of the session is, by the name and role the office shows on the map.
function colleagueTextOf(agentKey, colleagueOf) {
  const colleague = agentKey ? colleagueOf(agentKey) : null;
  return colleague ? [colleague.name, colleague.label].filter(Boolean).join(" · ") : null;
}

function rowTextOf(entry, tool, colleagueOf) {
  if (tool.kind === SHELL_KIND) return shellRowOf(entry, tool);
  if (tool.kind === MESSAGE_KIND) {
    const who = colleagueTextOf(entry.toAgentKey, colleagueOf);
    return { summary: tool.summary || tool.toolName, secondary: who ? fillPhrase(HISTORY_TEXT.messageTo, { who }) : "", isCode: false };
  }
  const secondary = tool.kind === READ_KIND && entry.detail && !entry.detail.includes("\n") ? entry.detail : "";
  return { summary: tool.summary || tool.toolName, secondary, isCode: false };
}

function bodyOf(entry, tool, state) {
  const parts = [];
  if (tool.kind === SHELL_KIND && entry.detail) parts.push(renderCommand(entry.detail));
  else if (tool.kind !== READ_KIND && entry.detail) parts.push(DETAIL_RENDERERS[tool.format](entry.detail, tool.language));
  if (entry.output !== undefined && (entry.output || tool.kind === SHELL_KIND)) parts.push(renderOutput(entry, state));
  return parts.join("");
}

function renderRow(entry, tool, state, colleagueOf = NO_COLLEAGUES) {
  const { summary, secondary, isCode } = rowTextOf(entry, tool, colleagueOf);
  const showsName = summary !== tool.toolName;
  return `<span class="tool-row">${renderState(state)}<span class="tool-glyph" aria-hidden="true">${esc(tool.glyph)}</span>
      <span class="tool-main"><span class="tool-summary${isCode ? " is-code" : ""}">${esc(summary)}</span>${secondary ? `<span class="tool-sub">${esc(secondary)}</span>` : ""}</span>
      ${showsName ? `<span class="tool-name">${esc(tool.toolName)}</span>` : ""}${stamp(entry.at)}</span>`;
}

function renderTool(entry, state, colleagueOf) {
  const tool = describeToolEntry(entry);
  const attributes = `class="entry tool" data-kind="${esc(tool.kind)}" data-state="${state}"`;
  const body = bodyOf(entry, tool, state);
  const row = renderRow(entry, tool, state, colleagueOf);
  if (!body) return `<div ${attributes}>${row}</div>`;
  const isOpen = state === TOOL_STATE.FAILED ? " open" : "";
  return `<details ${attributes} data-entry-key="${esc(entryKeyOf(entry))}"${isOpen}>
    <summary>${row}</summary><div class="tool-body">${body}</div></details>`;
}

function groupStateOf(items) {
  return items.some(({ state }) => state === TOOL_STATE.RUNNING) ? TOOL_STATE.RUNNING : TOOL_STATE.OK;
}

function readCountsText(items) {
  return readCountsOf(items)
    .map(({ toolName, count }) => countPhrase(ownValueOf(HISTORY_TEXT.readCounts, toolName) ?? HISTORY_TEXT.readCounts.other, count))
    .join(READ_COUNT_SEPARATOR);
}

function renderGroup(items) {
  const first = items[0].entry;
  const state = groupStateOf(items);
  const rows = items.map(({ entry, state: itemState }) => `<div class="entry tool" data-kind="${READ_KIND}">${renderRow(entry, describeToolEntry(entry), itemState)}</div>`);
  return `<details class="entry tool-group" data-entry-key="group-${esc(entryKeyOf(first))}">
    <summary><span class="tool-row">${renderState(state)}<span class="tool-glyph" aria-hidden="true">◇</span>
      <span class="tool-main"><span class="tool-summary">${HISTORY_TEXT.explored}</span><span class="tool-sub">${esc(readCountsText(items))}</span></span>${stamp(items.at(-1).entry.at)}</span></summary>
    <div class="group-items">${rows.join("")}</div></details>`;
}

const renderLabel = (text, at, extra = "") => `<div class="entry-label"><span>${esc(text)}</span>${extra}${stamp(at)}</div>`;

const historyImageUrl = (id) => `/api/history-images?id=${encodeURIComponent(id)}`;
const attachmentUrl = (fileName) => `/api/attachments/${encodeURIComponent(fileName)}`;

const renderThumbnail = (url, label) => `<a class="prompt-image" href="${esc(url)}" target="_blank" rel="noopener" title="${esc(label)}"><img src="${esc(url)}" alt="${esc(label)}" loading="lazy"></a>`;

// Images show as thumbnails that open whole; other attachments by name. The paths in the text are for the agent.
function renderAttached(images, attachments) {
  const pictures = [
    ...images.map((id, index) => renderThumbnail(historyImageUrl(id), `${HISTORY_TEXT.image} ${index + 1}`)),
    ...attachments.filter(({ name }) => isImageName(name)).map(({ name, fileName }) => renderThumbnail(attachmentUrl(fileName), name)),
  ];
  const files = attachments.filter(({ name }) => !isImageName(name)).map(({ name }) => `<li>${esc(name)}</li>`);
  return `${pictures.length ? `<div class="prompt-images">${pictures.join("")}</div>` : ""}${files.length ? `<ul class="prompt-attachments">${files.join("")}</ul>` : ""}`;
}

function renderPrompt(entry, label) {
  const { text, attachments } = splitAttachments(entry.text);
  const images = Array.isArray(entry.images) ? entry.images : [];
  return `<div class="entry prompt">${renderLabel(label, entry.at)}${text ? `<div class="prompt-text">${esc(text)}</div>` : ""}${renderAttached(images, attachments)}</div>`;
}

const renderBrief = (entry) => `<details class="entry brief" data-entry-key="${esc(entryKeyOf(entry))}">
    <summary>${renderLabel(HISTORY_TEXT.brief, entry.at, entry.subject ? `<span class="brief-subject">${esc(entry.subject)}</span>` : "")}</summary>
    <div class="md">${renderMarkdown(entry.text)}</div></details>`;

// A subagent's final report, closed to its first line like the hand-backs in Claude Code's own panel.
function renderReport(entry, state, colleagueOf) {
  const who = colleagueTextOf(entry.fromAgentKey, colleagueOf);
  const title = who ? fillPhrase(HISTORY_TEXT.reportFrom, { who }) : HISTORY_TEXT.report;
  const preview = textPreviewOf(entry.text);
  return `<details class="entry report" data-entry-key="${esc(entryKeyOf(entry))}">
    <summary>${renderLabel(title, entry.at)}${preview ? `<span class="report-preview">${esc(preview)}</span>` : ""}</summary>
    <div class="md">${renderMarkdown(entry.text)}</div></details>`;
}

function renderError(entry) {
  const detail = entry.detail ? `<div class="tool-body"><pre class="plain">${esc(entry.detail)}</pre></div>` : "";
  return `<div class="entry error"><span class="tool-row">${renderState(TOOL_STATE.FAILED)}<span class="tool-main"><span class="tool-summary">${esc(terminalEntryText(entry))}</span></span>${stamp(entry.at)}</span>${detail}</div>`;
}

const ENTRY_RENDERERS = {
  prompt: (entry) => renderPrompt(entry, HISTORY_TEXT.you),
  message: (entry) => renderPrompt(entry, `${HISTORY_TEXT.you} · ${HISTORY_TEXT.viaOffice}`),
  brief: renderBrief,
  report: renderReport,
  narration: (entry) => `<div class="entry narration"><span class="narration-mark" aria-hidden="true">●</span><div class="md">${renderMarkdown(entry.text)}</div></div>`,
  tool: renderTool,
  reply: (entry) => `<div class="entry reply">${renderLabel(HISTORY_TEXT.reply, entry.at)}<div class="md">${renderMarkdown(entry.text)}</div></div>`,
  error: renderError,
  note: (entry) => `<div class="entry note">${esc(terminalEntryText(entry))} <span class="when">· ${ago(entry.at)}</span></div>`,
};

function renderBlock(block, colleagueOf) {
  if (block.type === BLOCK.GROUP) return renderGroup(block.items);
  return (ownValueOf(ENTRY_RENDERERS, block.entry.kind) ?? ENTRY_RENDERERS.note)(block.entry, block.state, colleagueOf);
}

// colleagueOf finds another agent of the session by its key, so reports and messages say who they come from or go to.
export const renderEntries = (entries, { colleagueOf = NO_COLLEAGUES } = {}) => historyBlocks(entries).map((block) => renderBlock(block, colleagueOf)).join("");

export function renderHistory(entries, options) {
  return entries.length === 0 ? `<div class="entry note">${HISTORY_TEXT.empty}</div>` : renderEntries(entries, options);
}
