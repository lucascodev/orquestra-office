import { AGENT_SHEET_TEXT as TEXT } from "../data/text/pt-br/agent-sheet.js";
import { icon } from "../view/shared/icons.js";
import { renderMarkdown } from "../view/terminal/terminal-markdown.js";

const NEAR_BOTTOM_PX = 40;
const COPIED_LABEL_MS = 1_500;

export function createTerminalPane(pane) {
  const body = pane.querySelector("[data-slot='history']");
  const jump = pane.querySelector("[data-jump]");
  const expand = pane.querySelector("[data-expand]");
  const streaming = document.createElement("div");
  streaming.className = "entry reply streaming";
  let streamedText = "";
  let isFollowing = true;
  let pendingFrame = 0;

  // The history is drawn again on every update; what the user opened or closed stays that way.
  function replaceHistory(html) {
    const wasOpen = new Map([...body.querySelectorAll("details[data-entry-key]")].map((details) => [details.dataset.entryKey, details.open]));
    const wasExpanded = new Set([...body.querySelectorAll("[data-clamp-key][data-expanded]")].map((part) => part.dataset.clampKey));
    body.innerHTML = html;
    for (const details of body.querySelectorAll("details[data-entry-key]")) {
      const isOpen = wasOpen.get(details.dataset.entryKey);
      if (isOpen !== undefined) details.open = isOpen;
    }
    for (const part of body.querySelectorAll("[data-clamp-key]")) {
      if (wasExpanded.has(part.dataset.clampKey)) setExpanded(part, true);
    }
  }

  function setExpanded(part, isExpanded) {
    part.toggleAttribute("data-expanded", isExpanded);
    part.querySelector("[data-clamp-toggle]")?.setAttribute("aria-expanded", String(isExpanded));
  }

  const isNearBottom = () => body.scrollHeight - body.scrollTop - body.clientHeight < NEAR_BOTTOM_PX;
  pane.classList.toggle("no-clipboard", !navigator.clipboard);

  function scrollToEnd() {
    body.scrollTop = body.scrollHeight;
    isFollowing = true;
    jump.hidden = true;
  }

  function settle() {
    if (isFollowing) scrollToEnd();
    else jump.hidden = false;
  }

  function paintStreaming() {
    pendingFrame = 0;
    streaming.innerHTML = streamedText ? `<div class="md">${renderMarkdown(streamedText)}</div>` : "";
    settle();
  }

  async function copyFrom(button) {
    const block = button.closest("[data-raw], .code-block");
    const code = block?.querySelector("code");
    if (!block || (!code && block.dataset.raw === undefined)) return;
    const text = block.dataset.raw ?? code.textContent.replace(/^\$ /, "");
    const outcome = await navigator.clipboard.writeText(text).then(() => "done", () => "failed");
    button.textContent = TEXT.copyShort[outcome];
    setTimeout(() => { button.textContent = TEXT.copyShort.idle; }, COPIED_LABEL_MS);
  }

  function toggleExpanded() {
    const isExpanded = pane.classList.toggle("is-expanded");
    const label = isExpanded ? TEXT.shrinkTerminal : TEXT.expandTerminal;
    expand.setAttribute("aria-pressed", String(isExpanded));
    expand.setAttribute("aria-label", label);
    expand.title = label;
    expand.innerHTML = icon(isExpanded ? "collapse" : "expand");
    settle();
  }

  body.addEventListener("scroll", () => {
    isFollowing = isNearBottom();
    if (isFollowing) jump.hidden = true;
  });
  jump.addEventListener("click", scrollToEnd);
  expand.addEventListener("click", toggleExpanded);
  pane.addEventListener("click", (event) => {
    const copy = event.target.closest("[data-copy]");
    if (copy) copyFrom(copy);
    const toggle = event.target.closest("[data-clamp-toggle]");
    const part = toggle?.closest("[data-clamp-key]");
    if (part) setExpanded(part, !part.hasAttribute("data-expanded"));
  });
  pane.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !pane.classList.contains("is-expanded")) return;
    event.stopPropagation();
    toggleExpanded();
  });

  return {
    show(html) {
      replaceHistory(html);
      settle();
    },
    showLive(html, partial) {
      replaceHistory(html);
      streamedText = partial;
      paintStreaming();
      body.append(streaming);
    },
    append(html) {
      if (streaming.isConnected) streaming.insertAdjacentHTML("beforebegin", html);
      else body.insertAdjacentHTML("beforeend", html);
      streamedText = "";
      paintStreaming();
    },
    stream(text) {
      streamedText += text;
      if (!pendingFrame) pendingFrame = requestAnimationFrame(paintStreaming);
    },
  };
}
