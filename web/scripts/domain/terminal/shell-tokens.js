export const TOKEN = Object.freeze({ PROGRAM: "program", KEYWORD: "keyword", FLAG: "flag", STRING: "string", VARIABLE: "variable", OPERATOR: "operator", TEXT: "text" });

const PIECES = /(?<string>"(?:\\[\s\S]|[^"\\])*"?|'[^']*'?)|(?<variable>\$\{[^}]*\}|\$\w+)|(?<space>\s+)|(?<operator>\$\(|\d?>>?(?:&\d)?|<<?-?|&&|\|\||[|&;()])|(?<word>(?:\\[\s\S]|[^\s"'$<>|&;()\\])+|[\s\S])/g;
const ENV_ASSIGNMENT = /^[A-Za-z_]\w*=/;
const FLAG_WORD = /^--?[A-Za-z]/;
const KEYWORDS = new Set(["for", "while", "until", "if", "then", "else", "elif", "do", "done", "fi", "case", "esac", "in", "{", "}", "!"]);
// After these comes a name or a value, not a program.
const VALUE_KEYWORDS = new Set(["for", "case", "in", "done", "fi", "esac", "}"]);
const NEXT_COMMAND = new Set(["$(", "&&", "||", "|", "&", ";", "("]);

const kindOfPiece = (groups) => Object.keys(groups).find((name) => groups[name] !== undefined);

/** A command line cut into its parts, each with what it is; put together again they are the text as it was given. */
export function shellTokensOf(text) {
  const tokens = [];
  let expectsProgram = true;
  let startsWord = true;
  const wordKindOf = (word) => {
    if (!startsWord) return TOKEN.TEXT;
    if (expectsProgram && KEYWORDS.has(word)) {
      expectsProgram = !VALUE_KEYWORDS.has(word);
      return TOKEN.KEYWORD;
    }
    if (expectsProgram && ENV_ASSIGNMENT.test(word)) return TOKEN.VARIABLE;
    if (expectsProgram) {
      expectsProgram = false;
      return TOKEN.PROGRAM;
    }
    return FLAG_WORD.test(word) ? TOKEN.FLAG : TOKEN.TEXT;
  };
  for (const { 0: piece, groups } of String(text ?? "").matchAll(PIECES)) {
    const kind = kindOfPiece(groups);
    if (kind === "space") {
      tokens.push({ kind: TOKEN.TEXT, text: piece });
      if (piece.includes("\n")) expectsProgram = true;
    } else if (kind === "word") {
      tokens.push({ kind: wordKindOf(piece), text: piece });
    } else {
      tokens.push({ kind, text: piece });
      if (kind === TOKEN.OPERATOR && NEXT_COMMAND.has(piece)) expectsProgram = true;
    }
    startsWord = kind === "space" || kind === TOKEN.OPERATOR;
  }
  return tokens;
}
