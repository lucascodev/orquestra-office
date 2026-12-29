import { NAME_JOINERS } from "../../data/text/pt-br/names.js";

export const joinNames = (names) => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(NAME_JOINERS.between)}${NAME_JOINERS.last}${names.at(-1)}`);
