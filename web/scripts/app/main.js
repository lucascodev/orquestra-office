import { useLanguage } from "../data/text/language.js";
import { languageOfVisit } from "./page-language.js";

useLanguage(languageOfVisit());
await import("./page-text.js");
await import("./headquarters-main.js");
