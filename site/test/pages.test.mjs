import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { assembleSite } from "../assemble.mjs";
import { LANDING_CONTENT_SECURITY_POLICY } from "../content-security-policy.mjs";
import { isShownForWay } from "../scripts/install-way.js";
import { commandsOfWay, contentSecurityPoliciesIn, hasInlineScript, headOf, startTags, templatesOf, withoutTemplates } from "./support/html.mjs";
import { skeletonOf } from "./support/skeleton.mjs";

const SITE_DIR = fileURLToPath(new URL("..", import.meta.url));
const PUBLISHED_ORIGIN = "https://pages.example";
const PUBLISHED_BASE = `${PUBLISHED_ORIGIN}/orquestra-office/`;
const REPOSITORY_DIR = join(SITE_DIR, "..");
const PAGES = [
  { path: "index.html", lang: "pt-BR", url: PUBLISHED_BASE, readme: "README.pt-BR.md" },
  { path: "en/index.html", lang: "en", url: `${PUBLISHED_BASE}en/`, readme: "README.md" },
];
const ALTERNATE_LANGUAGES = ["en", "pt-BR", "x-default"];
const REFERENCE_ATTRIBUTES = ["href", "src"];
const ID_REFERENCE_ATTRIBUTES = ["aria-controls", "aria-labelledby"];
const EXTERNAL = /^(?:[a-z]+:)?\/\//i;
const EVENT_HANDLER = /^on/;
const INSTALL_SECTION = /<section [^>]*id="([^"]+)" aria-labelledby="([^"]+)">\s*<div [^>]*data-install>/;
const MIN_INSTALL_LINKS = 2;
const DEFAULT_INSTALL_WAY = "docker";
const AGENT_INSTALL_WAY = "agent";
const UPCOMING_INSTALL_WAY = "npx";
const UPCOMING_COMMAND = /npx orquestra-office/;
const UPCOMING_COPYABLE_COMMAND = /<span data-command>npx orquestra-office<\/span>/;
const DEMO_SOURCE = "data-demo-src";
const WIDE_SCREEN_ONLY = "data-demo-live";

const README_PROMPT = /```text\n([\s\S]*?)\n```/;
const README_COMMANDS = /```bash\n(git clone[\s\S]*?)\n```/;

const readmeBlock = (page, pattern) => pattern.exec(readFileSync(join(REPOSITORY_DIR, page.readme), "utf8").replaceAll("\r\n", "\n"))[1];
const readPage = (page) => readFileSync(join(SITE_DIR, page.path), "utf8");
const attribute = (tags, name, value) => tags.filter((tag) => tag.attributes.get(name) === value);

describe("landing pages", () => {
  let assembledDir;
  let workDir;

  before(() => {
    workDir = mkdtempSync(join(tmpdir(), "orquestra-pages-"));
    assembledDir = assembleSite(join(workDir, "_site"), { placeholders: [] });
  });

  after(() => rmSync(workDir, { recursive: true, force: true }));

  it("declares the language of each page", () => {
    for (const page of PAGES) {
      const [html] = startTags(readPage(page)).filter((tag) => tag.name === "html");
      assert.equal(html.attributes.get("lang"), page.lang, page.path);
    }
  });

  it("keeps the Portuguese and English pages with the same tags, attributes and references", () => {
    const [portuguese, english] = PAGES.map((page) => skeletonOf(readPage(page), { pageUrl: page.url, siteUrl: PUBLISHED_BASE }));
    assert.deepEqual(english, portuguese);
  });

  it("links each language to the other with hreflang and a canonical address", () => {
    const alternatesOf = (tags) => attribute(tags, "rel", "alternate").map((tag) => [tag.attributes.get("hreflang"), tag.attributes.get("href")]).sort();
    const [portugueseAlternates, englishAlternates] = PAGES.map((page) => alternatesOf(startTags(readPage(page))));
    assert.deepEqual(portugueseAlternates.map(([language]) => language), ALTERNATE_LANGUAGES);
    assert.deepEqual(englishAlternates, portugueseAlternates);
    for (const page of PAGES) {
      const tags = startTags(readPage(page));
      const [canonical] = attribute(tags, "rel", "canonical");
      const ownAlternate = attribute(tags, "hreflang", page.lang).find((tag) => tag.name === "link");
      assert.equal(canonical.attributes.get("href"), ownAlternate.attributes.get("href"), page.path);
    }
  });

  it("marks the current language in the language switch", () => {
    for (const page of PAGES) {
      const current = attribute(startTags(readPage(page)), "aria-current", "page");
      assert.equal(current.length, 1, page.path);
      assert.equal(current[0].attributes.get("hreflang"), page.lang, page.path);
    }
  });

  it("describes every image and frame", () => {
    for (const page of PAGES) {
      for (const tag of startTags(readPage(page))) {
        if (tag.name === "img") assert.ok(tag.attributes.get("alt")?.trim(), `${page.path}: image without alt`);
        if (tag.name === "iframe") assert.ok(tag.attributes.get("title")?.trim(), `${page.path}: frame without title`);
      }
    }
  });

  it("points every fragment and ARIA reference to an element of the same page", () => {
    for (const page of PAGES) {
      const tags = startTags(readPage(page));
      const ids = new Set(tags.map((tag) => tag.attributes.get("id")).filter(Boolean));
      const fragments = tags.map((tag) => tag.attributes.get("href")).filter((href) => href?.startsWith("#")).map((href) => href.slice(1));
      const ariaIds = tags.flatMap((tag) => ID_REFERENCE_ATTRIBUTES.map((name) => tag.attributes.get(name))).filter(Boolean).flatMap((value) => value.split(/\s+/));
      for (const id of [...fragments, ...ariaIds]) assert.ok(ids.has(id), `${page.path}: #${id} does not exist`);
    }
  });

  it("names every link to the install section like its heading", () => {
    for (const page of PAGES) {
      const html = readPage(page);
      const [, sectionId, titleId] = INSTALL_SECTION.exec(html);
      const [, title] = new RegExp(`id="${titleId}">([^<]+)<`).exec(html);
      const linkTexts = [...html.matchAll(new RegExp(`<a [^>]*href="#${sectionId}"[^>]*>([^<]+)</a>`, "g"))].map(([, text]) => text);
      assert.ok(linkTexts.length >= MIN_INSTALL_LINKS, page.path);
      for (const text of linkTexts) assert.equal(text, title, page.path);
    }
  });

  it("opens the install section on the Docker tab", () => {
    for (const page of PAGES) {
      const selectedWays = startTags(readPage(page)).filter((tag) => tag.attributes.get("role") === "tab" && tag.attributes.get("aria-selected") === "true").map((tag) => tag.attributes.get("data-install-tab"));
      assert.deepEqual(selectedWays, [DEFAULT_INSTALL_WAY], page.path);
    }
  });

  it("gives the same commands, in the same order, as the README", () => {
    for (const page of PAGES) assert.equal(commandsOfWay(readPage(page), DEFAULT_INSTALL_WAY).join("\n"), readmeBlock(page, README_COMMANDS), page.path);
  });

  it("gives the same prompt for the agent as the README", () => {
    for (const page of PAGES) assert.deepEqual(commandsOfWay(readPage(page), AGENT_INSTALL_WAY), [readmeBlock(page, README_PROMPT)], page.path);
  });

  it("shows no npx command and no copy button on the npx tab until the package is published", () => {
    for (const page of PAGES) {
      const shownHtml = withoutTemplates(readPage(page));
      assert.doesNotMatch(shownHtml, UPCOMING_COMMAND, page.path);
      const [copyButton] = startTags(shownHtml).filter((tag) => tag.attributes.has("data-copy-commands"));
      assert.ok(copyButton.attributes.has("data-install-way"), `${page.path}: the copy button shows on every tab`);
      assert.equal(isShownForWay(copyButton.attributes.get("data-install-way"), UPCOMING_INSTALL_WAY), false, page.path);
    }
  });

  it("loads the live demo only from the script and keeps a link that opens it on narrow screens", () => {
    for (const page of PAGES) {
      const tags = startTags(readPage(page));
      const [frame] = tags.filter((tag) => tag.name === "iframe");
      assert.equal(frame.attributes.has("src"), false, `${page.path}: the demo loads before the script checks the screen width`);
      assert.ok(frame.attributes.has(WIDE_SCREEN_ONLY) && frame.attributes.has("hidden"), `${page.path}: the demo frame shows without the script`);
      const demoAddress = frame.attributes.get(DEMO_SOURCE);
      assert.ok(demoAddress, `${page.path}: the demo frame has no address`);
      const narrowScreenLinks = tags.filter((tag) => tag.name === "a" && tag.attributes.get("href") === demoAddress && !tag.attributes.has(WIDE_SCREEN_ONLY));
      assert.equal(narrowScreenLinks.length, 1, `${page.path}: no link opens the demo on narrow screens`);
    }
  });

  it("opens the demo in the language of the page", () => {
    for (const page of PAGES) {
      const languages = [...readPage(page).matchAll(/modo=demo&amp;idioma=([\w-]+)/g)].map(([, language]) => language);
      assert.equal(languages.length, 3, page.path);
      for (const language of languages) assert.equal(language, page.lang.toLowerCase(), page.path);
    }
  });

  it("keeps the npx command in a template, ready to come back", () => {
    for (const page of PAGES) assert.match(templatesOf(readPage(page)), UPCOMING_COPYABLE_COMMAND, page.path);
  });

  it("declares exactly the expected content security policy once, in the head", () => {
    for (const page of PAGES) {
      const html = readPage(page);
      assert.deepEqual(contentSecurityPoliciesIn(html), [LANDING_CONTENT_SECURITY_POLICY], page.path);
      assert.deepEqual(contentSecurityPoliciesIn(headOf(html)), [LANDING_CONTENT_SECURITY_POLICY], `${page.path}: policy outside the head`);
    }
  });

  it("works under the content security policy without inline code or styles", () => {
    for (const page of PAGES) {
      const html = readPage(page);
      assert.equal(hasInlineScript(html), false, `${page.path}: inline script`);
      for (const tag of startTags(html)) {
        const attributeNames = [...tag.attributes.keys()];
        assert.ok(!attributeNames.includes("style"), `${page.path}: inline style on <${tag.name}>`);
        assert.deepEqual(attributeNames.filter((name) => EVENT_HANDLER.test(name)), [], `${page.path}: inline handler on <${tag.name}>`);
      }
    }
  });

  it("finds every local file the pages reference once the site is assembled", () => {
    for (const page of PAGES) {
      const references = startTags(readPage(page)).flatMap((tag) => REFERENCE_ATTRIBUTES.map((name) => tag.attributes.get(name))).filter((reference) => reference && !reference.startsWith("#") && !EXTERNAL.test(reference));
      for (const reference of references) {
        const { origin, pathname } = new URL(reference, page.url);
        assert.equal(origin, PUBLISHED_ORIGIN, `${page.path}: ${reference}`);
        assert.ok(pathname.startsWith(new URL(PUBLISHED_BASE).pathname), `${page.path}: ${reference} leaves the site`);
        const relativePath = decodeURIComponent(pathname.slice(new URL(PUBLISHED_BASE).pathname.length));
        const file = relativePath === "" || relativePath.endsWith("/") ? `${relativePath}index.html` : relativePath;
        assert.ok(existsSync(join(assembledDir, file)), `${page.path}: ${reference} is not in the site`);
      }
    }
  });
});
