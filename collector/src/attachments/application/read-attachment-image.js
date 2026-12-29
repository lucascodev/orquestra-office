import { IMAGE_MEDIA_TYPES } from "../domain/attachment-rules.js";

const extensionOf = (name) => String(name).split(".").pop().toLowerCase();

// An image attached from the page, to show it in the history; any other kind of attachment is only listed by name.
export function createReadAttachmentImage({ folder }) {
  return function readAttachmentImage(fileName) {
    const mediaType = IMAGE_MEDIA_TYPES[extensionOf(fileName)];
    const bytes = mediaType && folder ? folder.read(fileName) : null;
    return bytes ? { mediaType, bytes } : null;
  };
}
