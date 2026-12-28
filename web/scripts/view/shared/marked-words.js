import { matchingParts } from "../../domain/office/word-match.js";
import { esc } from "./escape-html.js";

export const markedWords = (text, words) => matchingParts(text, words).map((part) => (part.isMatch ? `<mark>${esc(part.text)}</mark>` : esc(part.text))).join("");
