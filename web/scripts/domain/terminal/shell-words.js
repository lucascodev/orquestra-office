const SPACES = new Set([" ", "\t", "\n"]);
const QUOTES = new Set(["'", "\""]);

// The words of one step as the shell would pass them, with the quotes taken off.
export function shellWordsOf(text) {
  const words = [];
  let word = "";
  let quote = null;
  let hasWord = false;
  for (const char of String(text ?? "")) {
    if (quote) {
      if (char === quote) quote = null;
      else word += char;
    } else if (QUOTES.has(char)) {
      quote = char;
      hasWord = true;
    } else if (SPACES.has(char)) {
      if (hasWord || word) words.push(word);
      word = "";
      hasWord = false;
    } else {
      word += char;
    }
  }
  if (hasWord || word) words.push(word);
  return words;
}
