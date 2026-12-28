import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { DAYLIGHT, SUNRISE, SUNSET } from "../scripts/data/headquarters-daylight.js";
import { clockHandsAt } from "../scripts/domain/ambient/clock-hands.js";
import { daylightAt } from "../scripts/domain/ambient/daylight.js";
import { createDailyRounds } from "../scripts/domain/behavior/daily-rounds.js";
import { GETTING_READY_SECONDS, staffActivityAt, workedSecondsAt } from "../scripts/domain/behavior/staff-day.js";
import { roundSecondsOf } from "../scripts/domain/behavior/staff-rounds.js";
import { layoutHeadquarters } from "../scripts/domain/headquarters/headquarters-layout.js";
import { headquartersSpots } from "../scripts/domain/headquarters/headquarters-spots.js";
import { headquartersRoutes } from "../scripts/domain/navigation/headquarters-routes.js";
import { DAY_SECONDS, HOUR_SECONDS, hourOf, localSecondsAt } from "../scripts/domain/shared/local-time.js";

const TODAY = 20_000 * DAY_SECONDS;
const at = (hour) => TODAY + hour * HOUR_SECONDS;
const brightnessOf = (hex) => [1, 3, 5].reduce((sum, from) => sum + parseInt(hex.slice(from, from + 2), 16), 0);

describe("the viewer's clock", () => {
  it("reads the hour on the wall, not the one in Greenwich", () => {
    const moment = new Date(2026, 5, 10, 21, 45, 0);
    assert.equal(hourOf(localSecondsAt(moment.getTime())), 21.75);
  });

  it("turns the hands of the wall clocks", () => {
    const quarter = Math.PI / 2;
    assert.deepEqual(clockHandsAt(3), { hour: quarter, minute: 0 });
    assert.deepEqual(clockHandsAt(15), { hour: quarter, minute: 0 });
    assert.equal(clockHandsAt(9.25).minute, quarter);
  });
});

describe("daylight", () => {
  const everyHalfHour = Array.from({ length: 48 }, (_, index) => index / 2);

  it("is bright at noon and dark at midnight, with the lamps the other way round", () => {
    const [noon, midnight] = [12, 0].map(daylightAt);
    assert.ok(noon.skyIntensity > midnight.skyIntensity && noon.sunIntensity > midnight.sunIntensity);
    assert.ok(brightnessOf(noon.sky) > brightnessOf(midnight.sky));
    assert.deepEqual([noon.lamps, midnight.lamps, noon.isDark, midnight.isDark], [0, 1, false, true]);
  });

  it("brings the sun up on one side, takes it down on the other and keeps it above the ground", () => {
    assert.ok(daylightAt(7).sunPlace.x > 5 && daylightAt(17).sunPlace.x < -5);
    assert.ok(daylightAt(12).sunPlace.y > daylightAt(7).sunPlace.y);
    assert.ok(everyHalfHour.every((hour) => daylightAt(hour).sunPlace.y > 5));
  });

  it("has no light coming from the side when the moon takes the place of the sun, so no shadow jumps", () => {
    for (const hour of [SUNRISE, SUNSET]) assert.equal(daylightAt(hour).sunIntensity, 0);
  });

  it("changes little by little all day long, midnight included", () => {
    const STEP = 0.05;
    const hours = Array.from({ length: 24 / STEP }, (_, index) => index * STEP);
    hours.forEach((hour, index) => {
      const [now, next] = [daylightAt(hour), daylightAt(hours[(index + 1) % hours.length])];
      for (const name of ["skyIntensity", "sunIntensity", "lamps"]) assert.ok(Math.abs(now[name] - next[name]) < 0.12, `${name} at ${hour}`);
    });
    assert.deepEqual({ ...DAYLIGHT.at(-1), hour: 0 }, DAYLIGHT[0]);
  });
});

describe("rounds of the day", () => {
  const rounds = createDailyRounds({ hours: [[8, 12], [13, 17]], everyMinutes: 60, offsetMinutes: 15 });

  it("only start within the hours, leaving time to finish", () => {
    const starts = Array.from({ length: 7 }, (_, index) => hourOf(rounds.startOf(index)));
    assert.deepEqual(starts.slice(0, 6), [8.25, 9.25, 10.25, 13.25, 14.25, 15.25]);
    assert.equal(starts[6], 8.25);
  });

  it("know the last one that started, even if it was yesterday, and count them without a gap", () => {
    const { number, elapsed } = rounds.lastAt(at(9.5));
    assert.equal(elapsed, 0.25 * HOUR_SECONDS);
    assert.equal(rounds.startOf(number), at(9.25));
    assert.equal(rounds.lastAt(at(7)).number, number - 2);
    assert.equal(rounds.lastAt(at(24 + 8.5)).number, number + 5);
  });
});

describe("the day of the staff", () => {
  const layout = layoutHeadquarters({});
  const spots = headquartersSpots(layout);
  const { routeFor } = headquartersRoutes(layout);
  const memberOf = (id) => spots.staff.find((member) => member.id === id);
  const everyFiveMinutes = Array.from({ length: 288 }, (_, index) => index / 12);
  const withRounds = spots.staff.filter(({ rounds }) => rounds);

  it("has everyone come, have lunch, rest between rounds and go home, but for you", () => {
    for (const id of ["technician", "caretaker", "librarian", "gardener"]) {
      const seen = new Set(everyFiveMinutes.map((hour) => staffActivityAt(memberOf(id), at(hour))));
      assert.deepEqual([...seen].sort(), ["away", "lunch", "onRound", "resting"], id);
    }
    assert.ok(everyFiveMinutes.every((hour) => staffActivityAt(memberOf("you"), at(hour)) === "onRound"));
  });

  it("leaves the building to the guard at night, and never to nobody", () => {
    const isIn = (id, hour) => staffActivityAt(memberOf(id), at(hour)) !== "away";
    const others = ["receptionist", "technician", "caretaker", "librarian", "gardener"];
    assert.ok(isIn("guard", 23) && isIn("guard", 3) && !isIn("guard", 12));
    assert.ok(others.every((id) => !isIn(id, 23)));
    assert.ok(everyFiveMinutes.every((hour) => ["guard", ...others].some((id) => isIn(id, hour))));
  });

  it("rests longer than it works, so nobody goes round and round without an end", () => {
    for (const { id, posts, rounds } of withRounds) {
      const { number } = rounds.lastAt(at(15));
      const every = rounds.startOf(number + 1) - rounds.startOf(number);
      assert.ok(GETTING_READY_SECONDS + roundSecondsOf(posts) < every / 2, id);
    }
  });

  it("gives time to walk to the first post from the break, the lunch and the street", () => {
    const SLOWEST_WALK = 1.275;
    const ROUTINE_CHECK_SECONDS = 2;
    const lengthOf = (way) => way.slice(1).reduce((sum, point, step) => sum + Math.hypot(point.x - way[step].x, point.z - way[step].z), 0);
    for (const { id, posts: [first], breaks } of withRounds) {
      for (const from of [breaks.resting.stop, breaks.lunch?.stop, spots.arrival].filter(Boolean)) {
        const arrives = ROUTINE_CHECK_SECONDS + lengthOf([from, ...routeFor(from, first.stop)]) / SLOWEST_WALK;
        assert.ok(arrives <= GETTING_READY_SECONDS + first.seconds - (first.workSeconds ?? 0), `${id}: ${arrives.toFixed(1)}`);
      }
    }
  });

  it("stops the clock of the work between rounds, always with a whole round done, and never turns it back", () => {
    const librarian = memberOf("librarian");
    const roundSeconds = roundSecondsOf(librarian.posts);
    let last = 0;
    for (let hour = 0; hour < 24; hour += 0.01) {
      const worked = workedSecondsAt(librarian, at(hour));
      assert.ok(worked >= last - 1e-6);
      last = worked;
      if (staffActivityAt(librarian, at(hour)) !== "onRound") assert.ok(Math.abs(worked / roundSeconds - Math.round(worked / roundSeconds)) < 1e-6);
    }
  });

  it("gives nobody a place that someone else has at the same time", () => {
    const placeAt = (member, hour) => {
      const activity = staffActivityAt(member, at(hour));
      return activity === "onRound" ? null : (member.breaks[activity] ?? member.posts[0]).stop;
    };
    for (const hour of everyFiveMinutes) {
      const taken = spots.staff.filter((member) => staffActivityAt(member, at(hour)) !== "away").map((member) => placeAt(member, hour)).filter(Boolean).map(({ x, z }) => `${x}|${z}`);
      assert.equal(new Set(taken).size, taken.length, `${hour}: ${taken}`);
    }
  });
});
