import { activeLanguage } from "../data/text/language.js";
import { otherLanguage, preferredLanguage } from "../domain/text/preferred-language.js";
import { readPreference, writePreference } from "../infra/local-preferences.js";

const LANGUAGE_PARAM = "idioma";
const LANGUAGE_KEY = "office.language";

export const languageOfVisit = ({ location = window.location, browser = navigator.language } = {}) =>
  preferredLanguage({ asked: new URLSearchParams(location.search).get(LANGUAGE_PARAM), chosen: readPreference(LANGUAGE_KEY), browser });

/** The texts are picked while the page loads, so a new language needs a new load, at an address that no longer asks for the old one. */
export function switchLanguage({ location = window.location } = {}) {
  writePreference(LANGUAGE_KEY, otherLanguage(activeLanguage()));
  const address = new URL(location.href);
  if (!address.searchParams.has(LANGUAGE_PARAM)) return location.reload();
  address.searchParams.delete(LANGUAGE_PARAM);
  location.replace(address.href);
}
