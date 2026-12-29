import { fillPhrase } from "../../domain/text/fill-phrase.js";
import { esc } from "./escape-html.js";

/** A phrase of the catalog with pieces of HTML in its slots. The phrase is escaped; the pieces must already be safe. */
export const fillHtml = (phrase, pieces) => fillPhrase(esc(phrase), pieces);
