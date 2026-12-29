// The files the collector accepts as attachments, the same list it checks: images, PDFs and plain text.
export const IMAGE_EXTENSIONS = ["png", "jpg", "jpeg", "gif", "webp"];
export const ATTACHMENT_EXTENSIONS = [
  ...IMAGE_EXTENSIONS, "pdf",
  "txt", "md", "json", "csv", "log", "yaml", "yml", "toml", "xml", "html", "css",
  "js", "ts", "tsx", "jsx", "py", "rs", "go", "java", "cs", "sql", "diff", "patch",
];
export const ATTACHMENT_BYTES_LIMIT = 8 * 1024 * 1024;
export const ATTACHMENTS_PER_MESSAGE = 6;
