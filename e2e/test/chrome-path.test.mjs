import assert from "node:assert/strict";
import { test } from "node:test";
import { findChrome } from "../support/chrome-path.mjs";

test("CHROME_PATH wins over the usual places", () => {
  assert.equal(findChrome({ platform: "linux", env: { CHROME_PATH: "/opt/chrome" }, exists: () => true }), "/opt/chrome");
});

test("the first installed browser of the system is used", () => {
  const exists = (path) => path === "/usr/bin/chromium";
  assert.equal(findChrome({ platform: "linux", env: {}, exists }), "/usr/bin/chromium");
});

test("no browser gives null, also on a system without known places", () => {
  assert.equal(findChrome({ platform: "linux", env: {}, exists: () => false }), null);
  assert.equal(findChrome({ platform: "aix", env: {}, exists: () => true }), null);
});
