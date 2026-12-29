import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { MATCH_MS, PAIR_GAME, ralliersAmong, wishesWithGamePairs } from "../scripts/domain/behavior/game-pairs.js";
import { placeAgents } from "../scripts/domain/behavior/room-places.js";
import { layoutHeadquarters } from "../scripts/domain/headquarters/headquarters-layout.js";
import { headquartersSpots } from "../scripts/domain/headquarters/headquarters-spots.js";

const TWO_SEATS = 2;
const STARTED = 1_000_000;
const playing = (...keys) => new Map(keys.map((key) => [key, { stop: { activityId: PAIR_GAME }, matchSince: STARTED }]));
const playersOf = (wishes, { previous = new Map(), now = STARTED } = {}) => {
  const paired = wishesWithGamePairs(new Map(Object.entries(wishes)), { seatCount: TWO_SEATS, previous, now });
  return [...paired.wishes].filter(([, wish]) => wish[0] === PAIR_GAME).map(([key]) => key);
};

describe("a match needs two", () => {
  it("calls someone with free time to play, and only one", () => {
    const players = playersOf({ ana: [PAIR_GAME, "sofa"], bia: ["coffee", PAIR_GAME], caio: ["water", PAIR_GAME] });
    assert.equal(players.length, 2);
    assert.ok(players.includes("ana"));
  });

  it("does something else when there is nobody to call", () => {
    const { wishes } = wishesWithGamePairs(new Map([["ana", [PAIR_GAME, "arcade", "sofa"]]]), { seatCount: TWO_SEATS, previous: new Map(), now: STARTED });
    assert.deepEqual(wishes.get("ana"), ["arcade", "sofa"]);
  });

  it("lets the match last its time, even when neither would choose it any more, and then both leave", () => {
    const wishes = { ana: ["sofa"], bia: ["coffee"], caio: [PAIR_GAME], davi: ["sofa"] };
    const previous = playing("ana", "bia");
    assert.deepEqual(playersOf(wishes, { previous, now: STARTED + MATCH_MS - 1 }), ["ana", "bia"]);
    assert.deepEqual(playersOf(wishes, { previous, now: STARTED + MATCH_MS }), ["caio", "davi"]);
  });

  it("goes on with the same two while either still wants to play", () => {
    const wishes = { ana: ["sofa"], bia: [PAIR_GAME], caio: [PAIR_GAME] };
    assert.deepEqual(playersOf(wishes, { previous: playing("ana", "bia"), now: STARTED + MATCH_MS }), ["ana", "bia"]);
  });

  it("ends when one of them goes back to work", () => {
    assert.deepEqual(playersOf({ ana: ["sofa"], caio: ["coffee"] }, { previous: playing("ana", "bia"), now: STARTED + 1 }), []);
  });

  it("only starts once both are at the table", () => {
    const at = (key, isStill, activityId = PAIR_GAME) => ({ key, isStill, activityId });
    assert.deepEqual([...ralliersAmong([at("ana", true), at("bia", false)])], []);
    assert.deepEqual([...ralliersAmong([at("ana", true), at("bia", true), at("caio", true, "sofa")])], ["ana", "bia"]);
  });
});

describe("the game room through the day", () => {
  const NOW = 1_800_000_000_000;
  const MINUTES = 30;
  const CHECK_MS = 2_000;

  for (const count of [1, 2, 3, 6]) {
    it(`never has someone playing alone, with ${count} in free time`, () => {
      const agents = Array.from({ length: count }, (_, i) => ({ key: `claude:${i}`, kind: "main", parentKey: null, status: "idle", activity: null, startedAt: i, updatedAt: NOW, endedAt: null }));
      const project = { key: "c:/demo", name: "demo", template: "cafe", createdAt: 0, updatedAt: NOW, team: [], agents: Object.fromEntries(agents.map((agent) => [agent.key, agent])) };
      const spots = headquartersSpots(layoutHeadquarters({ [project.key]: project }));
      const freeSince = new Map(agents.map(({ key }) => [key, NOW]));
      const playersSeen = new Set();
      let previous = new Map();
      for (let now = NOW; now < NOW + MINUTES * 60_000; now += CHECK_MS) {
        previous = placeAgents({ agents, now, spots, freeSince, previous });
        playersSeen.add([...previous.values()].filter((place) => place.stop.activityId === PAIR_GAME).length);
      }
      assert.deepEqual([...playersSeen].sort(), count === 1 ? [0] : [0, 2]);
    });
  }
});
