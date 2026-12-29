// A file the agent touched, by its name first and the folder it sits in after, as a code editor's tab shows it.
export function splitFilePath(path) {
  const parts = String(path ?? "").replace(/[\\/]+$/, "").split(/[\\/]/);
  const name = parts.pop() ?? "";
  return { name, folder: parts.join("/") };
}
