export const LANGUAGE = Object.freeze({ PORTUGUESE: "pt-br", ENGLISH: "en" });

export const LANGUAGE_TAGS = { [LANGUAGE.PORTUGUESE]: "pt-BR", [LANGUAGE.ENGLISH]: "en" };

let active = LANGUAGE.PORTUGUESE;

export const activeLanguage = () => active;

/** Has to run before the page loads the texts: each catalog picks its language once, when it is first read. */
export function useLanguage(language) {
  active = language;
}

export const inLanguage = (texts) => texts[active];
