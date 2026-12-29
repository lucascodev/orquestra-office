import { LANGUAGE } from "../../data/text/language.js";

const ENGLISH_TAG = /^en\b/i;

const isKnown = (language) => Object.values(LANGUAGE).includes(language);

/** The address wins over what the person chose here before, and that over the browser. Whoever reads neither gets Portuguese. */
export function preferredLanguage({ asked, chosen, browser }) {
  const picked = [asked, chosen].find(isKnown);
  if (picked) return picked;
  return ENGLISH_TAG.test(browser ?? "") ? LANGUAGE.ENGLISH : LANGUAGE.PORTUGUESE;
}

export const otherLanguage = (language) => (language === LANGUAGE.ENGLISH ? LANGUAGE.PORTUGUESE : LANGUAGE.ENGLISH);
