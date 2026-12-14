import { COMPOSER_TEXT } from "../data/text/pt-br/composer.js";
import { attachmentProblemOf, isImageName } from "../domain/composer/attachment-check.js";
import { fillPhrase } from "../domain/text/fill-phrase.js";
import { renderAttachmentChips } from "../view/sheet/composer-view.js";

const DRAGGING_CLASS = "is-dragging";
const PASTED_IMAGE_NAME = "imagem-colada.png";

function base64Of(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

// A pasted screenshot comes with a generic name, or none; it gets one that says what it is.
const nameOf = (file) => (file.name && file.name !== "image.png" ? file.name : PASTED_IMAGE_NAME);

/**
 * The attachments of the message box: picked with the button, pasted or dropped, shown as chips until sent. upload sends
 * one file to the collector and answers with its name and the path the agent will open, or null when it failed.
 */
export function createComposer({ form, upload, onStatus }) {
  const input = form.querySelector("textarea");
  const picker = form.querySelector("[data-attach-input]");
  const chips = form.querySelector('[data-slot="attachments"]');
  const zone = form.querySelector("[data-drop-zone]");
  let items = [];

  function show() {
    chips.hidden = items.length === 0;
    chips.innerHTML = renderAttachmentChips(items);
  }

  function add(files) {
    for (const file of files) {
      const name = nameOf(file);
      const problem = attachmentProblemOf({ name, size: file.size }, items.length);
      if (problem) {
        onStatus(fillPhrase(COMPOSER_TEXT.errors[problem], { name }), true);
        continue;
      }
      items = [...items, { file, name, previewUrl: isImageName(name) ? URL.createObjectURL(file) : null }];
    }
    show();
  }

  function remove(index) {
    const [removed] = items.splice(index, 1);
    if (removed?.previewUrl) URL.revokeObjectURL(removed.previewUrl);
    items = [...items];
    show();
    input.focus();
  }

  function clear() {
    items.forEach((item) => item.previewUrl && URL.revokeObjectURL(item.previewUrl));
    items = [];
    show();
  }

  // Uploaded one by one, so a failure names the file; nothing is sent while any of them failed.
  async function uploadAll() {
    const uploaded = [];
    for (const item of items) {
      const saved = await upload({ name: item.name, data: await base64Of(item.file) }).catch(() => null);
      if (!saved) throw new Error(fillPhrase(COMPOSER_TEXT.uploadFailed, { name: item.name }));
      uploaded.push(saved);
    }
    return uploaded;
  }

  form.querySelector("[data-attach]").addEventListener("click", () => picker.click());
  picker.addEventListener("change", () => {
    add([...picker.files]);
    picker.value = "";
  });
  chips.addEventListener("click", (event) => {
    const button = event.target.closest("[data-remove-attachment]");
    if (button) remove(Number(button.dataset.removeAttachment));
  });
  input.addEventListener("paste", (event) => {
    const files = [...(event.clipboardData?.files ?? [])];
    if (!files.length) return;
    event.preventDefault();
    add(files);
  });
  // Enter sends, like in Claude Code; Shift+Enter breaks the line, and a composition in progress (accents, IME) is left alone.
  input.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" || event.shiftKey || event.isComposing) return;
    event.preventDefault();
    form.requestSubmit();
  });
  zone.addEventListener("dragover", (event) => {
    if (!event.dataTransfer?.types.includes("Files")) return;
    event.preventDefault();
    zone.classList.add(DRAGGING_CLASS);
  });
  zone.addEventListener("dragleave", () => zone.classList.remove(DRAGGING_CLASS));
  zone.addEventListener("drop", (event) => {
    zone.classList.remove(DRAGGING_CLASS);
    if (!event.dataTransfer?.files.length) return;
    event.preventDefault();
    add([...event.dataTransfer.files]);
  });

  return { uploadAll, clear, count: () => items.length };
}
