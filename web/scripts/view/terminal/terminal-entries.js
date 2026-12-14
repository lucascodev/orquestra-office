import { CARD_TOOL_KINDS, FILE_CHANGE_KINDS, FILE_TOOL_NAMES, LINE_PREVIEWS } from "../../data/terminal-previews.js";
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
import { changeCountsOf } from "../../domain/terminal/change-counts.js";
import { splitFilePath } from "../../domain/terminal/file-path.js";
import { linePreviewOf, linesOf } from "../../domain/terminal/line-preview.js";
import { describeToolEntry, diffLines, isClippedDetail, toolLabelOf } from "../../domain/terminal/terminal-format.js";
import { textPreviewOf } from "../../domain/terminal/text-preview.js";
import { hasAskedQuestions } from "../../domain/terminal/asked-questions.js";
import { renderAskedQuestions } from "./asked-questions-view.js";
import { countPhrase } from "../../domain/text/count-phrase.js";
import { fillPhrase } from "../../domain/text/fill-phrase.js";
import { esc } from "../shared/escape-html.js";
import { ago, clockTime } from "../shared/format.js";
import { splitHighlightedLines } from "./highlighted-lines.js";
import { clampedBlock, clampedLines } from "./line-clamp.js";
import { codeBlock, highlight, renderMarkdown } from "./terminal-markdown.js";

const DIFF_SIGNS = { add: "+", del: "−", same: " " };
const SHELL_KIND = "shell";
const READ_KIND = "read";
const READ_COUNT_SEPARATOR = " · ";
const MESSAGE_KIND = "message";
const NO_COLLEAGUES = () => null;

const stamp = (at) => (at ? `<time class="stamp" datetime="${new Date(at).toISOString()}">${clockTime(at)}</time>` : "");
const entryKeyOf = (entry) => entry.toolUseId ?? `${entry.kind}-${entry.at ?? ""}`;
const copyButton = () => `<button type="button" class="copy-btn" data-copy>${HISTORY_TEXT.copy}</button>`;

function renderDiff(detail, key) {
  const rows = diffLines(detail).map((line) => `<span class="diff-line ${line.kind}"><span class="diff-sign" aria-hidden="true">${DIFF_SIGNS[line.kind]}</span>${esc(line.text)}</span>`);
  return clampedLines(rows, LINE_PREVIEWS.diff, { key: `${key}:diff`, className: "diff" });
}

// The command one step per line after a prompt that names the folder it ran in; copying still gives what the agent typed.
function renderCommand(command, key) {
  const { folder, steps } = shellSummaryOf(command);
  const shown = steps.length ? formatShellSteps(steps) : String(command);
  const prompt = `<span class="prompt-dir">${folder ? `${esc(folder)} ` : ""}$</span> `;
  const lines = splitHighlightedLines(highlight(shown, "bash")).map((html, index) => `<span class="line">${index === 0 ? prompt : ""}${html}</span>`);
  return `<div class="card-part shell-command" data-raw="${esc(command)}">${copyButton()}${clampedLines(lines, LINE_PREVIEWS.command, { key: `${key}:command`, className: "hljs" })}</div>`;
}

const renderOutputLine = (line) => {
  const tone = outputToneOf(line);
  return tone ? `<span class="out-line" data-tone="${tone}">${esc(line)}</span>` : `<span class="out-line">${esc(line)}</span>`;
};

const exitBadgeOf = (entry) => (Number.isInteger(entry.exitCode) && entry.exitCode !== 0 ? `<span class="code-exit">${esc(fillPhrase(HISTORY_TEXT.exitCode, { code: entry.exitCode }))}</span>` : "");

function renderOutput(entry, key) {
  const lines = linesOf(entry.output).map(renderOutputLine);
  const shown = lines.length ? clampedLines(lines, LINE_PREVIEWS.output, { key: `${key}:output` }) : `<pre class="lines muted">${HISTORY_TEXT.noOutput}</pre>`;
  return `<div class="card-part output">${shown}</div>`;
}

const renderRunning = () => `<div class="card-part output is-running"><span class="running-line">${HISTORY_TEXT.running}</span></div>`;

// Code the agent wrote, numbered as an editor shows it.
function renderNumberedCode(detail, language, key) {
  const lines = splitHighlightedLines(highlight(detail, language)).map((html, index) => `<span class="line numbered" data-n="${index + 1}"><span>${html}</span></span>`);
  return `<div class="card-part code" data-raw="${esc(detail)}">${copyButton()}${clampedLines(lines, LINE_PREVIEWS.code, { key: `${key}:code`, className: "hljs" })}</div>`;
}

function renderFields(fields) {
  if (fields.length === 0) return "";
  const rows = fields.map(({ key, value }) => `<dt>${esc(key)}</dt><dd>${esc(value)}</dd>`).join("");
  return `<dl class="doc-fields">${rows}</dl>`;
}

// A Markdown file the agent wrote reads as the document it is, with its raw text one click away.
function renderDocument(detail, language, key) {
  const { fields, body } = splitFrontMatter(detail);
  const preview = `${renderFields(fields)}<div class="md">${renderMarkdown(body)}</div>${isClippedDetail(detail) ? `<p class="doc-clipped">${HISTORY_TEXT.clipped}</p>` : ""}`;
  const isLong = key && linePreviewOf(linesOf(body).length, LINE_PREVIEWS.document).hiddenCount > 0;
  return `<div class="card-part doc-preview">${isLong ? clampedBlock(preview, { key: `${key}:document` }) : preview}</div>
  <details class="doc-source"><summary>${HISTORY_TEXT.source}</summary>${codeBlock(detail, language)}</details>`;
}

const DETAIL_RENDERERS = {
  document: (detail, language) => renderDocument(detail, language, null),
  code: (detail, language) => codeBlock(detail, language),
  text: (detail) => `<pre class="plain">${esc(detail)}</pre>`,
};

const CARD_DETAIL_RENDERERS = {
  document: (detail, language, key) => renderDocument(detail, language, key),
  diff: (detail, _language, key) => `<div class="card-part">${renderDiff(detail, key)}</div>`,
  code: renderNumberedCode,
  command: (detail, _language, key) => renderCommand(detail, key),
};

function renderDot(state) {
  const label = HISTORY_TEXT.toolStates[state];
  return `<span class="tool-dot" data-state="${state}" title="${esc(label)}" role="img" aria-label="${esc(label)}"></span>`;
}

// What a command does: the agent's own description when it wrote one, else what the command is known to do, else its first step.
function shellTitleOf(entry, tool) {
  const shell = shellSummaryOf(entry.detail);
  const phrase = shell.intent ? ownValueOf(COMMAND_INTENTS, shell.intent.intentId) : undefined;
  const lead = entry.subject ? tool.summary : phrase && fillPhrase(phrase, { subject: shell.intent.subject });
  if (lead) return { title: esc(lead), sub: "", isCode: false };
  return { title: esc(shell.headline || tool.summary), sub: "", isCode: Boolean(shell.headline) };
}

// Who another agent of the session is, by the name and role the office shows on the map.
function colleagueTextOf(agentKey, colleagueOf) {
  const colleague = agentKey ? colleagueOf(agentKey) : null;
  return colleague ? [colleague.name, colleague.label].filter(Boolean).join(" · ") : null;
}

const isFileEntry = (entry, tool) => FILE_TOOL_NAMES.has(tool.toolName) && typeof entry.subject === "string" && entry.subject !== "";

function titleOf(entry, tool, colleagueOf) {
  if (isFileEntry(entry, tool)) {
    const { name, folder } = splitFilePath(entry.subject);
    return { title: `<span class="tool-file">${esc(name)}</span>`, sub: folder, isCode: false };
  }
  if (tool.kind === SHELL_KIND) return shellTitleOf(entry, tool);
  if (tool.kind === MESSAGE_KIND) {
    const who = colleagueTextOf(entry.toAgentKey, colleagueOf);
    return { title: esc(tool.summary || tool.toolName), sub: who ? fillPhrase(HISTORY_TEXT.messageTo, { who }) : "", isCode: false };
  }
  const sub = tool.kind === READ_KIND && entry.detail && !entry.detail.includes("\n") ? entry.detail : "";
  return { title: esc(tool.summary || tool.toolName), sub, isCode: false };
}

function renderChanges(counts) {
  if (!counts || (counts.added === 0 && counts.removed === 0)) return "";
  const added = counts.added ? `<span class="add">+${counts.added}</span>` : "";
  const removed = counts.removed ? `<span class="del">−${counts.removed}</span>` : "";
  return `<span class="tool-changes">${added}${removed}</span>`;
}

// One line per tool, as the editor panel shows it: how it went, the tool, then what it did.
function renderRow(entry, tool, state, colleagueOf = NO_COLLEAGUES, changes = "") {
  const { title, sub, isCode } = titleOf(entry, tool, colleagueOf);
  return `<span class="tool-row">${renderDot(state)}<span class="tool-name">${esc(toolLabelOf(tool.toolName))}</span>
      <span class="tool-main"><span class="tool-title${isCode ? " is-code" : ""}">${title}</span>${sub ? `<span class="tool-sub">${esc(sub)}</span>` : ""}</span>
      ${changes}${stamp(entry.at)}</span>`;
}

function cardBodyOf(entry, tool, state, key) {
  const parts = [];
  if (hasAskedQuestions(entry)) parts.push(renderAskedQuestions(entry));
  const render = ownValueOf(CARD_DETAIL_RENDERERS, tool.format);
  if (entry.detail && render) parts.push(render(entry.detail, tool.language, key));
  if (entry.output) parts.push(renderOutput(entry, key));
  else if (tool.kind === SHELL_KIND && state === TOOL_STATE.RUNNING) parts.push(renderRunning());
  else if (tool.kind === SHELL_KIND && entry.output !== undefined) parts.push(renderOutput(entry, key));
  return parts.join("");
}

const changesBadgeOf = (entry, tool) => (FILE_CHANGE_KINDS.has(tool.kind) ? renderChanges(changeCountsOf(tool.format, entry.detail)) : "");

// Commands and file changes stay open, as cards with what ran and what came out; long parts close to their ends.
function renderCard(entry, tool, state, colleagueOf) {
  const key = entryKeyOf(entry);
  const changes = tool.kind === SHELL_KIND ? exitBadgeOf(entry) : changesBadgeOf(entry, tool);
  const row = renderRow(entry, tool, state, colleagueOf, changes);
  const body = cardBodyOf(entry, tool, state, key);
  return `<div class="entry tool is-card" data-kind="${esc(tool.kind)}" data-state="${state}" data-entry-key="${esc(key)}">${row}${body ? `<div class="tool-card">${body}</div>` : ""}</div>`;
}

function detailsBodyOf(entry, tool) {
  const parts = [];
  if (tool.kind !== READ_KIND && entry.detail) parts.push((ownValueOf(DETAIL_RENDERERS, tool.format) ?? DETAIL_RENDERERS.text)(entry.detail, tool.language, entryKeyOf(entry)));
  if (entry.output) parts.push(`<div class="tool-card">${renderOutput(entry, entryKeyOf(entry))}</div>`);
  return parts.join("");
}

function renderTool(entry, state, colleagueOf) {
  const tool = describeToolEntry(entry);
  if (CARD_TOOL_KINDS.has(tool.kind) || hasAskedQuestions(entry)) return renderCard(entry, tool, state, colleagueOf);
  const attributes = `class="entry tool" data-kind="${esc(tool.kind)}" data-state="${state}"`;
  const body = detailsBodyOf(entry, tool);
  const row = renderRow(entry, tool, state, colleagueOf, exitBadgeOf(entry));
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
    <summary><span class="tool-row">${renderDot(state)}
      <span class="tool-main"><span class="tool-title">${HISTORY_TEXT.explored}</span><span class="tool-sub">${esc(readCountsText(items))}</span></span>${stamp(items.at(-1).entry.at)}</span></summary>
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
  const detail = entry.detail ? `<div class="tool-card"><div class="card-part output"><pre class="lines">${esc(entry.detail)}</pre></div></div>` : "";
  return `<div class="entry error"><span class="tool-row">${renderDot(TOOL_STATE.FAILED)}<span class="tool-main"><span class="tool-title">${esc(terminalEntryText(entry))}</span></span>${stamp(entry.at)}</span>${detail}</div>`;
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
