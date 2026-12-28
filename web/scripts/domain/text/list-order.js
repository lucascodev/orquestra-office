import { LOCALE } from "../../data/text/pt-br/locale.js";

/** The order of names in a list, in the language of the screen. */
export const compareNames = (one, other, options) => one.localeCompare(other, LOCALE, options);
