import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { switchLanguage } from "../scripts/app/page-language.js";
import { LANGUAGE } from "../scripts/data/text/language.js";
import { PAGE_TEXT } from "../scripts/data/text/pt-br/page.js";
import { otherLanguage, preferredLanguage } from "../scripts/domain/text/preferred-language.js";

const CATALOG_FOLDERS = ["../scripts/data/text/", "../scripts/infra/demo/text/"].map((path) => new URL(path, import.meta.url));
const FIELD = /\{\w+\}/g;
const TEXT_ELEMENT = /<(\w+)[^>]*\bdata-text="([^"]+)"[^>]*>([^<]*)</g;
const TAG_WITH_ATTRIBUTES = /<[^>]*\bdata-text-attributes="([^"]+)"[^>]*>/g;
const INDEX_PAGE = readFileSync(new URL("../index.html", import.meta.url), "utf8");

const namesIn = (folder) => readdirSync(folder).filter((name) => name.endsWith(".js")).sort();
const fieldsOf = (text) => [...new Set(text.match(FIELD) ?? [])].sort();

/** What both languages must agree on: the keys, the size of the lists, the fields of the phrases and the arguments of the functions. */
function shapeOf(value) {
  if (typeof value === "string") return fieldsOf(value);
  if (typeof value === "function") return `function of ${value.length}`;
  if (Array.isArray(value)) return value.map(shapeOf);
  if (value && typeof value === "object") return Object.fromEntries(Object.keys(value).sort().map((key) => [key, shapeOf(value[key])]));
  return value;
}

describe("catalogs in two languages", () => {
  for (const folder of CATALOG_FOLDERS) {
    const portuguese = new URL("pt-br/", folder);
    const english = new URL("en/", folder);
    it(`has the same files in ${folder.pathname.split("/scripts/").at(-1)}`, () => assert.deepEqual(namesIn(english), namesIn(portuguese)));
    for (const name of namesIn(portuguese)) {
      it(`has the same keys and fields in ${name}`, async () => {
        const [ptBr, en] = await Promise.all([import(new URL(name, portuguese).href), import(new URL(name, english).href)]);
        assert.deepEqual(shapeOf({ ...en }), shapeOf({ ...ptBr }));
        const chosen = await import(new URL(name, folder).href);
        assert.deepEqual(Object.keys(chosen).sort(), Object.keys(ptBr).sort(), "what the page reads");
      });
    }
  }
});

describe("texts of index.html", () => {
  const unescaped = (text) => text.replaceAll("&amp;", "&").trim();

  it("come from the catalog, which has in Portuguese what the page already shows", () => {
    const written = [...INDEX_PAGE.matchAll(TEXT_ELEMENT)];
    assert.ok(written.length > 0);
    for (const [, , key, text] of written) assert.equal(unescaped(text), PAGE_TEXT[key], key);
  });

  it("include the names and hints of the attributes", () => {
    const tags = [...INDEX_PAGE.matchAll(TAG_WITH_ATTRIBUTES)];
    assert.ok(tags.length > 0);
    for (const [tag, pairs] of tags) {
      for (const [attribute, key] of pairs.split(" ").map((pair) => pair.split(":"))) assert.ok(tag.includes(` ${attribute}="${PAGE_TEXT[key]}"`), `${attribute}:${key}`);
    }
  });

  it("use every key of the catalog", () => {
    const used = new Set([
      ...[...INDEX_PAGE.matchAll(TEXT_ELEMENT)].map(([, , key]) => key),
      ...[...INDEX_PAGE.matchAll(TAG_WITH_ATTRIBUTES)].flatMap(([, pairs]) => pairs.split(" ").map((pair) => pair.split(":")[1])),
    ]);
    assert.deepEqual(Object.keys(PAGE_TEXT).filter((key) => !used.has(key)), []);
  });
});

describe("language of a visit", () => {
  it("follows the browser, in Portuguese unless it is in English", () => {
    assert.equal(preferredLanguage({ asked: null, chosen: null, browser: "en-GB" }), LANGUAGE.ENGLISH);
    assert.equal(preferredLanguage({ asked: null, chosen: null, browser: "pt-BR" }), LANGUAGE.PORTUGUESE);
    assert.equal(preferredLanguage({ asked: null, chosen: null, browser: "de" }), LANGUAGE.PORTUGUESE);
    assert.equal(preferredLanguage({ asked: null, chosen: null, browser: undefined }), LANGUAGE.PORTUGUESE);
  });

  it("obeys the address first and then what the person chose, and ignores a language it does not have", () => {
    assert.equal(preferredLanguage({ asked: "en", chosen: "pt-br", browser: "pt-BR" }), LANGUAGE.ENGLISH);
    assert.equal(preferredLanguage({ asked: null, chosen: "pt-br", browser: "en" }), LANGUAGE.PORTUGUESE);
    assert.equal(preferredLanguage({ asked: "fr", chosen: null, browser: "en" }), LANGUAGE.ENGLISH);
  });

  it("switches between the two", () => {
    assert.equal(otherLanguage(LANGUAGE.ENGLISH), LANGUAGE.PORTUGUESE);
    assert.equal(otherLanguage(LANGUAGE.PORTUGUESE), LANGUAGE.ENGLISH);
  });

  it("loads the page again after a switch, at an address that no longer asks for the old language", () => {
    const calls = [];
    const at = (href) => ({ href, reload: () => calls.push("reload"), replace: (address) => calls.push(address) });
    switchLanguage({ location: at("http://localhost:8420/?modo=demo") });
    switchLanguage({ location: at("http://localhost:8420/?modo=demo&idioma=pt-br") });
    assert.deepEqual(calls, ["reload", "http://localhost:8420/?modo=demo"]);
  });
});
