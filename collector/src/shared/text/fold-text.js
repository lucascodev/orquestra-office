const DIACRITICS = /\p{Diacritic}/gu;

/** The text without accents or case, so "memoria" finds "Memória". */
export const foldText = (text) => String(text ?? "").normalize("NFD").replace(DIACRITICS, "").toLocaleLowerCase();
