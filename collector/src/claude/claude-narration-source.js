import { claudeTranscriptAgentKeyOf, claudeTranscriptNewsOf, claudeTranscriptPathOf } from "./claude-transcript.js";

/**
 * What the agent behind a hook wrote since its last hook, read from its transcript through readNewLines(relativePath).
 * Null when the hook names no transcript the office may read.
 */
export function createClaudeNarrationSource({ readNewLines, now = Date.now }) {
  return function narrationOf(payload) {
    const path = claudeTranscriptPathOf(payload);
    if (!path) return null;
    const { narration, promptImages, toolImages } = claudeTranscriptNewsOf(readNewLines(path), now());
    return { agentKey: claudeTranscriptAgentKeyOf(payload), entries: narration, promptImages, toolImages };
  };
}
