/** One line of a Claude Code transcript, or null when it is cut, still being written, or not JSON at all. */
export function transcriptRecordOf(line) {
  try {
    return JSON.parse(line);
  } catch {
    return null;
  }
}

export function transcriptTimeOf(record, fallback) {
  const at = Date.parse(record?.timestamp);
  return Number.isFinite(at) ? at : fallback;
}

export const transcriptBlocksOf = (record) => (Array.isArray(record?.message?.content) ? record.message.content : []);
