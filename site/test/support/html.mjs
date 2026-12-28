const START_TAG = /<([a-zA-Z][\w-]*)((?:\s+[^\s=>/]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?)*)\s*\/?>/g;
const ATTRIBUTE = /([^\s=>/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g;
const HEAD = /<head(?:\s[^>]*)?>([\s\S]*?)<\/head>/;
const BODY = /<body[^>]*>([\s\S]*)<\/body>/;
const POLICY_HEADER = "content-security-policy";
const TEMPLATE = /<template\b[^>]*>[\s\S]*?<\/template>/g;
const INLINE_SCRIPT = /<script(?![^>]*\bsrc=)[^>]*>/;

function attributesOf(source) {
  const attributes = new Map();
  for (const [, name, doubleQuoted, singleQuoted, bare] of source.matchAll(ATTRIBUTE)) {
    attributes.set(name.toLowerCase(), doubleQuoted ?? singleQuoted ?? bare ?? "");
  }
  return attributes;
}

export const startTags = (html) => [...html.matchAll(START_TAG)].map(([, name, attributes]) => ({ name: name.toLowerCase(), attributes: attributesOf(attributes) }));

export const headOf = (html) => HEAD.exec(html)?.[1] ?? "";

export const bodyOf = (html) => BODY.exec(html)?.[1] ?? "";

export const hasInlineScript = (html) => INLINE_SCRIPT.test(html);

export const contentSecurityPoliciesIn = (html) => startTags(html).filter((tag) => tag.name === "meta" && tag.attributes.get("http-equiv")?.toLowerCase() === POLICY_HEADER).map((tag) => tag.attributes.get("content"));

export const withoutTemplates = (html) => html.replace(TEMPLATE, "");

export const templatesOf = (html) => html.match(TEMPLATE)?.join("\n") ?? "";

const COMMAND = /<span data-command>([\s\S]*?)<\/span>/g;
const TAG = /<[^>]+>/g;
const ENTITIES = [["&lt;", "<"], ["&gt;", ">"], ["&amp;", "&"]];

const textOf = (html) => ENTITIES.reduce((text, [entity, character]) => text.replaceAll(entity, character), html.replace(TAG, ""));

// The commands the copy button takes from the panel of one way to install.
export function commandsOfWay(html, way) {
  const panel = new RegExp(`<div class="install-panel"[^>]*data-install-way="${way}">([\\s\\S]*?)</div>`).exec(html)?.[1] ?? "";
  return [...panel.matchAll(COMMAND)].map(([, command]) => textOf(command));
}
