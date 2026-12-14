import { test } from "node:test";
import assert from "node:assert/strict";
import { createInboxPresence } from "../src/control/domain/inbox-presence.js";

test("a session counts as having the mod while it keeps asking, and stops counting a few periods after it stops", () => {
  let clock = 0;
  const presence = createInboxPresence({ now: () => clock });
  let changes = 0;
  presence.onChange(() => { changes += 1; });

  presence.see("claude:s1");
  presence.see("claude:s1");
  assert.deepEqual(presence.keys(), ["claude:s1"]);
  assert.equal(changes, 1);

  clock = 7_999;
  presence.sweep();
  assert.equal(presence.isPresent("claude:s1"), true);

  clock = 8_000;
  presence.sweep();
  assert.deepEqual(presence.keys(), []);
  assert.equal(changes, 2);
});
