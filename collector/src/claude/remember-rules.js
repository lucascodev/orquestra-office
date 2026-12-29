import { clip } from "../shared/text/clip.js";

const RULE_LIMIT = 200;
const RULES_SHOWN = 5;

function rulesOf(suggestion) {
  if (suggestion?.type === "addRules" && suggestion.behavior === "allow" && Array.isArray(suggestion.rules)) {
    return suggestion.rules
      .filter((rule) => typeof rule?.toolName === "string")
      .map((rule) => (typeof rule.ruleContent === "string" && rule.ruleContent ? `${rule.toolName}(${rule.ruleContent})` : rule.toolName));
  }
  if (suggestion?.type === "addDirectories" && Array.isArray(suggestion.directories)) return suggestion.directories.filter((dir) => typeof dir === "string");
  return [];
}

/**
 * What "don't ask again" would let through, as the terminal words it, read from the suggestions Claude Code sent with the
 * request. Empty when it suggested none, and then the page does not offer it. Only shown: the hook applies the suggestions
 * from its own payload, never from here.
 */
export function rememberRulesOf(suggestions) {
  if (!Array.isArray(suggestions)) return [];
  return suggestions.flatMap(rulesOf).slice(0, RULES_SHOWN).map((rule) => clip(rule, RULE_LIMIT));
}
