import { NOTICES_TEXT } from "../../data/text/pt-br/notices.js";
import { fillPhrase } from "../text/fill-phrase.js";

export const noticeText = ({ kind, agentName, projectName }) => ({
  title: fillPhrase(NOTICES_TEXT.kinds[kind].notice, { name: agentName }),
  body: projectName,
});

export const titleWithCount = (title, count) => (count > 0 ? `(${count}) ${title}` : title);
