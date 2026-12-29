import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readdirSync, readFileSync, rmSync, utimesSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ATTACHMENT_OUTCOME, createSaveAttachment } from "../src/attachments/application/save-attachment.js";
import { attachmentKindOf, safeAttachmentNameOf } from "../src/attachments/domain/attachment-name.js";
import { createAttachmentsFolder } from "../src/attachments/infra/attachments-folder.js";

const base64 = (text) => Buffer.from(text).toString("base64");

function withFolder(run) {
  const dir = mkdtempSync(join(tmpdir(), "office-attachments-"));
  try {
    return run(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

test("an attachment's name keeps only safe characters and never a folder", () => {
  assert.equal(safeAttachmentNameOf("C:\\Users\\ana\\Captura de tela (2).PNG"), "Captura-de-tela-2.png");
  assert.equal(safeAttachmentNameOf("../../.ssh/config.json"), "config.json");
  assert.equal(safeAttachmentNameOf("relatório final.md"), "relatorio-final.md");
  assert.equal(safeAttachmentNameOf(".env"), "anexo.env");
});

test("images, PDFs and text files are accepted, programs are not", () => {
  assert.deepEqual(["a.png", "a.PDF", "a.md", "a.exe", "a.sh", "a"].map(attachmentKindOf), ["image", "document", "text", null, null, null]);
});

test("a saved attachment is written with a random prefix and answered with the path on this machine", () => {
  withFolder((dir) => {
    const save = createSaveAttachment({ folder: createAttachmentsFolder({ dir }), hostDir: "C:\\Users\\ana\\.orquestra-office\\attachments\\" });
    const { outcome, attachment } = save({ name: "tela.png", data: base64("png bytes") });
    assert.equal(outcome, ATTACHMENT_OUTCOME.SAVED);
    const [fileName] = readdirSync(dir);
    assert.match(fileName, /^[0-9a-f]{8}-tela\.png$/);
    assert.equal(readFileSync(join(dir, fileName), "utf8"), "png bytes");
    assert.deepEqual(attachment, { name: "tela.png", kind: "image", path: `C:/Users/ana/.orquestra-office/attachments/${fileName}` });
  });
});

test("an unsupported type, a broken body, a file over 8 MB or a missing folder is refused and nothing is written", () => {
  withFolder((dir) => {
    const save = createSaveAttachment({ folder: createAttachmentsFolder({ dir }), hostDir: dir });
    assert.equal(save({ name: "virus.exe", data: base64("x") }).outcome, ATTACHMENT_OUTCOME.UNSUPPORTED);
    assert.equal(save({ name: "a.png", data: "not base64!" }).outcome, ATTACHMENT_OUTCOME.INVALID);
    assert.equal(save({ name: "a.png", data: "A".repeat(12 * 1024 * 1024) }).outcome, ATTACHMENT_OUTCOME.TOO_LARGE);
    assert.deepEqual(readdirSync(dir), []);
  });
  assert.equal(createSaveAttachment({ folder: null, hostDir: null })({ name: "a.png", data: "" }).outcome, ATTACHMENT_OUTCOME.UNAVAILABLE);
});

test("attachments older than the cutoff are swept, newer ones stay", () => {
  withFolder((dir) => {
    const folder = createAttachmentsFolder({ dir });
    const old = folder.save("old.txt", base64("a"));
    folder.save("new.txt", base64("b"));
    const longAgo = new Date(Date.now() - 10 * 24 * 60 * 60 * 1000);
    utimesSync(join(dir, old), longAgo, longAgo);
    folder.removeOlderThan(Date.now() - 3 * 24 * 60 * 60 * 1000);
    assert.deepEqual(readdirSync(dir).map((name) => name.slice(9)), ["new.txt"]);
  });
});

test("an attached image is read back only by a name the folder gave out, and only as an image", async () => {
  const { createReadAttachmentImage } = await import("../src/attachments/application/read-attachment-image.js");
  withFolder((dir) => {
    const folder = createAttachmentsFolder({ dir });
    const image = folder.save("tela.png", base64("png"));
    const notes = folder.save("notas.md", base64("# notas"));
    const read = createReadAttachmentImage({ folder });
    assert.deepEqual(read(image), { mediaType: "image/png", bytes: Buffer.from("png") });
    assert.equal(read(notes), null);
    assert.equal(read("../../secret.png"), null);
    assert.equal(read("00000000-missing.png"), null);
  });
});
