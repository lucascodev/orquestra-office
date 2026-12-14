import { test } from "node:test";
import assert from "node:assert/strict";
import { claudeModCommands, isMarketplaceListed } from "../lib/claude-mod-commands.mjs";

test("the mod installs from this repository as a user-wide marketplace, and refreshes it when it was added before", () => {
  assert.deepEqual(claudeModCommands({ repoRoot: "C:/repo/", isRemoving: false, isMarketplaceKnown: false }), [
    ["plugin", "marketplace", "add", "C:/repo/", "--scope", "user"],
    ["plugin", "install", "orquestra-office@orquestra-office", "--scope", "user"],
  ]);
  assert.deepEqual(claudeModCommands({ repoRoot: "C:/repo/", isRemoving: false, isMarketplaceKnown: true })[0], ["plugin", "marketplace", "update", "orquestra-office"]);
});

test("removing takes out the plugin and then its marketplace", () => {
  assert.deepEqual(claudeModCommands({ repoRoot: "x", isRemoving: true, isMarketplaceKnown: true }), [
    ["plugin", "uninstall", "orquestra-office@orquestra-office"],
    ["plugin", "marketplace", "remove", "orquestra-office"],
  ]);
});

test("the marketplace is known only when the list names it", () => {
  assert.equal(isMarketplaceListed('[{"name":"orquestra-office","source":"directory"}]'), true);
  assert.equal(isMarketplaceListed('[{"name":"claude-plugins-official"}]'), false);
  assert.equal(isMarketplaceListed(undefined), false);
});
