import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { BUTTERFLIES, DIRT_KINDS, FOUNTAIN_FISH, RACK_LIGHT_CYCLES, ROBOT_RADIUS } from "../scripts/data/headquarters-ambient.js";
import { TREE_SPECIES } from "../scripts/data/headquarters-trees.js";
import { litGroups } from "../scripts/domain/ambient/blink-pattern.js";
import { createCleaningRound } from "../scripts/domain/ambient/cleaning-round.js";
import { createRobotDrive } from "../scripts/domain/ambient/robot-drive.js";
import { robotObstaclesOf } from "../scripts/domain/ambient/robot-obstacles.js";
import { flagSwingAt, swayAt } from "../scripts/domain/ambient/breeze.js";
import { butterflyAt } from "../scripts/domain/ambient/flutter.js";
import { RAKE_SECONDS } from "../scripts/data/headquarters-garden.js";
import { RAKING_PHASES } from "../scripts/domain/ambient/raking.js";
import { createLeafFall } from "../scripts/domain/ambient/leaf-fall.js";
import { placeAlong } from "../scripts/domain/ambient/patrol.js";
import { dropAt, fishAt, jetsAround } from "../scripts/domain/ambient/water.js";
import { areaOfPoint } from "../scripts/domain/headquarters/area-of-point.js";
import { layoutHeadquarters } from "../scripts/domain/headquarters/headquarters-layout.js";
import { headquartersSpots } from "../scripts/domain/headquarters/headquarters-spots.js";
import { headquartersRoutes } from "../scripts/domain/navigation/headquarters-routes.js";
import { crossesRect } from "../scripts/domain/navigation/segment-crossing.js";

const DECIMALS = 1e6;
const round = (value) => Math.round(value * DECIMALS) / DECIMALS;
const round2 = (value) => Math.round(value * 100) / 100;
const placeOf = ({ x, z }) => [round(x), round(z)];

describe("blinking lights", () => {
  const cycles = [{ everySeconds: 1, offSeconds: 0.25 }, { everySeconds: 2, offSeconds: 0.5 }];

  it("turns each group off for the first moment of its own cycle", () => {
    assert.deepEqual(litGroups(cycles, 0), [false, false]);
    assert.deepEqual(litGroups(cycles, 0.3), [true, false]);
    assert.deepEqual(litGroups(cycles, 0.6), [true, true]);
    assert.deepEqual(litGroups(cycles, 1.1), [false, true]);
    assert.deepEqual(litGroups(cycles, 2.3), [true, false]);
  });

  it("leaves every light on when motion is reduced", () => {
    assert.deepEqual(litGroups(RACK_LIGHT_CYCLES, null), RACK_LIGHT_CYCLES.map(() => true));
  });
});

describe("patrol round a closed path", () => {
  const square = [{ x: 0, z: 0 }, { x: 4, z: 0 }, { x: 4, z: 2 }, { x: 0, z: 2 }];

  it("goes along each side, facing the way it moves, and starts over after a lap", () => {
    assert.deepEqual(placeOf(placeAlong(square, 1)), [1, 0]);
    assert.equal(placeAlong(square, 1).heading, Math.PI / 2);
    assert.deepEqual(placeOf(placeAlong(square, 5)), [4, 1]);
    assert.equal(placeAlong(square, 5).heading, 0);
    assert.deepEqual(placeOf(placeAlong(square, 7)), [3, 2]);
    assert.deepEqual(placeOf(placeAlong(square, 13)), [1, 0]);
  });
});

describe("turning at a corner", () => {
  const square = [{ x: 0, z: 0 }, { x: 4, z: 0 }, { x: 4, z: 2 }, { x: 0, z: 2 }];

  it("eases into the new side instead of snapping to it", () => {
    const [before, turning, after] = [3.99, 4.15, 4.5].map((distance) => placeAlong(square, distance).heading);
    assert.equal(before, Math.PI / 2);
    assert.ok(turning > after && turning < before);
    assert.equal(after, 0);
  });
});

const FRAME_SECONDS = 1 / 30;
const framesOf = (seconds, step) => Array.from({ length: Math.floor(seconds / step) }, (_, index) => index * step);

describe("dirt on a robot's round", () => {
  const EVERY_SECONDS = 600;
  const LAPS_WATCHED = 12;
  const robot = {
    id: "test", speed: 1, dirt: ["paper", "crumbs", "dust"], schedule: { hours: [[0, 24]], everyMinutes: EVERY_SECONDS / 60 },
    path: [{ x: 0, z: 0, sway: 0.3 }, { x: 20, z: 0, sway: 0.3 }, { x: 20, z: 10, sway: 0.3 }, { x: 0, z: 10, sway: 0.3 }],
  };
  const round = createCleaningRound(robot);
  const robotAt = (seconds) => {
    const { number, elapsed } = round.lastAt(seconds);
    return { round: number, travelled: Math.min(round.lap, elapsed * robot.speed) };
  };
  const heapsAt = (seconds) => robot.dirt.map((_, entry) => round.dirtAt(entry, seconds, robotAt(seconds)));
  const totalAt = (seconds) => heapsAt(seconds).reduce((sum, { amount }) => sum + amount, 0);

  it("gathers little by little between one lap and the next, never all at once", () => {
    for (let lap = 1; lap < LAPS_WATCHED; lap += 1) {
      const watched = framesOf(EVERY_SECONDS - round.lap, 1).map((after) => totalAt(lap * EVERY_SECONDS + round.lap + after));
      assert.ok(watched.slice(1).every((total, index) => total >= watched[index] && total - watched[index] < 0.05), `lap ${lap}`);
      assert.equal(watched[0], 0);
    }
  });

  it("is all gone when the robot is back on its base, and the robot stays there until the next lap", () => {
    for (let lap = 1; lap < LAPS_WATCHED; lap += 1) {
      const back = lap * EVERY_SECONDS + round.lap / robot.speed;
      assert.equal(totalAt(back), 0);
      assert.deepEqual([back, back + 200, (lap + 1) * EVERY_SECONDS - 1].map((seconds) => robotAt(seconds).travelled), [round.lap, round.lap, round.lap]);
    }
    assert.deepEqual(placeOf(round.placeAt(3, round.lap)), [0, 0]);
  });

  it("falls somewhere else, in another size, before every lap", () => {
    const heaps = Array.from({ length: LAPS_WATCHED }, (_, lap) => heapsAt((lap + 1) * EVERY_SECONDS - 1)).flat().filter(({ amount }) => amount > 0);
    assert.ok(new Set(heaps.map((heap) => placeOf(heap).join())).size === heaps.length && heaps.length > LAPS_WATCHED);
    assert.ok(new Set(heaps.map(({ size }) => round2(size))).size > LAPS_WATCHED / 2);
  });

  it("is only picked up by the robot going over it", () => {
    for (let lap = 1; lap < LAPS_WATCHED; lap += 1) {
      let before = heapsAt(lap * EVERY_SECONDS);
      for (const after of framesOf(round.lap, FRAME_SECONDS)) {
        const seconds = lap * EVERY_SECONDS + after;
        const { travelled } = robotAt(seconds);
        const at = round.placeAt(lap, travelled);
        const now = heapsAt(seconds);
        now.forEach((heap, entry) => {
          if (heap.amount < before[entry].amount) assert.ok(Math.hypot(at.x - before[entry].x, at.z - before[entry].z) < ROBOT_RADIUS + 0.1);
        });
        before = now;
      }
    }
  });
});

describe("a robot among people", () => {
  const SPEED = 0.5;
  const EVERY_SECONDS = 600;
  const BODY = 0.2;
  const robot = {
    id: "alone", speed: SPEED, dirt: [], schedule: { hours: [[0, 24]], everyMinutes: EVERY_SECONDS / 60 },
    path: [{ x: 0, z: 0, sway: 0 }, { x: 10, z: 0, sway: 0 }, { x: 10, z: 6, sway: 0 }, { x: 0, z: 6, sway: 0 }],
  };
  const wall = (z) => ({ x: -1, z, w: 12, d: 0.1 });

  function watch({ peopleAt, obstacles = [], seconds = EVERY_SECONDS - 1 }) {
    const drive = createRobotDrive({ speed: SPEED, facing: 0, round: createCleaningRound(robot), obstacles });
    return framesOf(seconds, FRAME_SECONDS).map((after) => {
      const people = peopleAt(after);
      return { after, people, ...drive(EVERY_SECONDS + after, people) };
    });
  }
  const nearest = (frames) => Math.min(...frames.flatMap(({ x, z, people }) => people.map((person) => Math.hypot(person.x - x, person.z - z))));

  it("does one lap and stays on its base until the next", () => {
    const frames = watch({ peopleAt: () => [] });
    const back = frames.findIndex(({ travelled }) => travelled >= 32);
    assert.ok(Math.abs(frames[back].after - 32 / SPEED) < 1);
    assert.ok(frames.slice(back).every(({ x, z, isWaiting }) => Math.hypot(x, z) < 1e-6 && !isWaiting));
  });

  it("goes round someone who stands on its way, without touching, and still gets back", () => {
    const frames = watch({ peopleAt: () => [{ x: 5, z: 0, isWalking: false }, { x: 10, z: 3.1, isWalking: false }] });
    assert.ok(nearest(frames) > ROBOT_RADIUS + BODY);
    assert.deepEqual(placeOf(frames.at(-1)), [0, 0]);
    assert.ok(frames.every(({ isWaiting }) => !isWaiting));
  });

  it("waits, with its light on, when there is no room beside them, and goes on once they leave", () => {
    const LEAVES_AT = 60;
    const frames = watch({ obstacles: [wall(-0.5), wall(0.4)], peopleAt: (after) => (after < LEAVES_AT ? [{ x: 5, z: 0, isWalking: false }] : []) });
    assert.ok(nearest(frames) > ROBOT_RADIUS + BODY);
    assert.ok(frames.some(({ after, isWaiting }) => isWaiting && after < LEAVES_AT));
    assert.deepEqual(placeOf(frames.at(-1)), [0, 0]);
  });

  it("never drives into someone who crosses its way", () => {
    const crossing = (after) => [{ x: 4, z: 4 - (after % 16) * 0.5, isWalking: true }, { x: 10 - (after % 12), z: 0.1, isWalking: true }];
    const frames = watch({ peopleAt: crossing });
    frames.slice(1).forEach((frame, index) => {
      const before = frames[index];
      if (frame.x === before.x && frame.z === before.z) return;
      for (const person of frame.people) {
        const distance = Math.hypot(person.x - frame.x, person.z - frame.z);
        assert.ok(distance > ROBOT_RADIUS + BODY || distance >= Math.hypot(person.x - before.x, person.z - before.z) - 1e-9);
      }
    });
    assert.deepEqual(placeOf(frames.at(-1)), [0, 0]);
  });

  it("moves without jumping, whatever the people do", () => {
    const frames = watch({ peopleAt: (after) => [{ x: 5 + Math.sin(after / 7), z: Math.cos(after / 5) * 0.4, isWalking: false }] });
    assert.ok(frames.slice(1).every((frame, index) => Math.hypot(frame.x - frames[index].x, frame.z - frames[index].z) < SPEED * FRAME_SECONDS * 1.6));
  });
});

const PROJECT_COUNTS = [0, 5, 12];

function projectsWithPeople(count) {
  return Object.fromEntries(Array.from({ length: count }, (_, index) => {
    const key = `c:/demo/p${index}`;
    const agent = { key: `claude:${index}`, name: "Ana", label: "Claude Code", kind: "main", status: "working", startedAt: index };
    return [key, { key, name: `p${index}`, template: "cafe", team: [], createdAt: index, updatedAt: index, agents: { [agent.key]: agent } }];
  }));
}

describe("cleaning robots", () => {
  const standing = (spots, staff) => [
    ...[...spots.freeTime.values()].flat(), ...[...spots.duties.values()].flat(), ...spots.desks.values(),
    ...staff.flatMap(({ posts, breaks }) => [...posts, breaks.lunch, breaks.resting].filter(Boolean).map(({ stop }) => stop)),
  ].map(({ x, z }) => ({ x, z, isWalking: false }));

  for (const count of PROJECT_COUNTS) {
    const layout = layoutHeadquarters(projectsWithPeople(count));
    const obstacles = robotObstaclesOf(layout);

    it(`go round without touching a wall, a desk, furniture or the garden with ${count} projects`, () => {
      for (const robot of layout.ambient.robots) {
        const { lap, placeAt } = createCleaningRound(robot);
        const places = Array.from({ length: 6 }, (_, round) => framesOf(lap, 0.12).map((travelled) => placeAt(round, travelled))).flat();
        const touched = places.flatMap((at) => obstacles.filter((rect) => crossesRect(at, at, rect, ROBOT_RADIUS)).map((rect) => rect.id ?? JSON.stringify(rect)));
        assert.deepEqual([...new Set(touched)], [], robot.id);
      }
    });

    it(`finish the lap before the next one with every spot of the building taken, with ${count} projects`, () => {
      const spots = headquartersSpots(layout);
      const isGuard = ({ id }) => id === "guard";
      const shifts = [spots.staff.filter(isGuard), spots.staff.filter((member) => !isGuard(member))].map((staff) => standing(spots, staff));
      for (const [robot, people] of layout.ambient.robots.flatMap((each) => shifts.map((shift) => [each, shift]))) {
        const round = createCleaningRound(robot);
        const drive = createRobotDrive({ speed: robot.speed, facing: 0, round, obstacles });
        const start = 86_400 + (robot.schedule.hours[0][0] * 60 + (robot.schedule.offsetMinutes ?? 0)) * 60;
        const frames = framesOf(robot.schedule.everyMinutes * 60 - 1, 0.2).map((after) => drive(start + after, people));
        assert.ok(frames.some(({ travelled }) => travelled < 1), `${robot.id} never left`);
        assert.equal(frames.at(-1).travelled, round.lap, robot.id);
        const touched = frames.flatMap((at) => obstacles.filter((rect) => crossesRect(at, at, rect, ROBOT_RADIUS - 0.01)));
        assert.deepEqual(touched, [], robot.id);
      }
    });
  }

  for (const count of PROJECT_COUNTS) {
    it(`park in a corner nobody walks over on the way in, to a desk, to a break or to work, with ${count} projects`, () => {
      const layout = layoutHeadquarters(projectsWithPeople(count));
      const spots = headquartersSpots(layout);
      const { routeFor } = headquartersRoutes(layout);
      const stops = [...spots.desks.values(), ...[...spots.freeTime.values()].flat(), ...spots.staff.flatMap(({ posts }) => posts.map(({ stop }) => stop))];
      const [coffee] = spots.freeTime.get("coffee");
      const ways = [spots.arrival, coffee].flatMap((from) => stops.map((stop) => [from, ...routeFor(from, stop)]));
      for (const { id, base } of layout.ambient.robots) {
        const parked = { x: base.x - ROBOT_RADIUS, z: base.z - ROBOT_RADIUS, w: ROBOT_RADIUS * 2, d: ROBOT_RADIUS * 2 };
        const walkedOver = ways.filter((way) => way.slice(1).some((to, index) => crossesRect(way[index], to, parked)));
        assert.equal(walkedOver.length, 0, `${id}: ${JSON.stringify(walkedOver[0])}`);
      }
    });
  }

  it("each keeps to the area it is named after, and only finds dirt the building knows how to draw", () => {
    const layout = layoutHeadquarters({});
    const areas = { corridor: "corridor", pantry: "pantry", work: "work", reception: "reception", lawn: "yard" };
    for (const { id, path, dirt } of layout.ambient.robots) {
      assert.deepEqual([...new Set(path.map((point) => areaOfPoint(layout, point)))], [areas[id]]);
      assert.ok(dirt.length > 0 && dirt.every((kind) => Object.hasOwn(DIRT_KINDS, kind)), id);
    }
  });
});

describe("fountain", () => {
  it("throws each drop in an arc from the bowl to the water", () => {
    const arc = { from: { x: 0, y: 1, z: 0 }, to: { x: 1, y: 0, z: 0 }, rise: 0.5 };
    assert.deepEqual(dropAt(arc, 0), { x: 0, y: 1, z: 0 });
    assert.deepEqual(dropAt(arc, 0.5), { x: 0.5, y: 1, z: 0 });
    assert.deepEqual(dropAt(arc, 1), { x: 1, y: 0, z: 0 });
  });

  it("spreads the jets evenly round the middle", () => {
    const jets = jetsAround({ x: 5, z: 5 }, { count: 4, fromRadius: 0.2, toRadius: 1, fromY: 1, toY: 0, rise: 0.1 });
    assert.deepEqual(jets.map(({ to }) => placeOf(to)), [[6, 5], [5, 6], [4, 5], [5, 4]]);
  });

  it("keeps the fish in the water, between the column and the rim", () => {
    const { fountain } = layoutHeadquarters({}).yard;
    for (const swim of FOUNTAIN_FISH) {
      for (let seconds = 0; seconds < swim.everySeconds; seconds += 0.5) {
        const { x, z } = fishAt(fountain, swim, seconds);
        const reach = Math.hypot(x - fountain.x, z - fountain.z);
        assert.ok(reach > 0.4 && reach < fountain.radius - 0.2);
      }
    }
  });
});

describe("breeze", () => {
  it("leans the treetops a little, and not at all when motion is reduced", () => {
    assert.ok([1, 2, 3, 4].every((seconds) => Math.abs(swayAt(0.3, seconds).x) < 0.05));
    assert.deepEqual(swayAt(0.3, null), { x: 0, z: 0 });
  });

  it("holds the flag at the pole and swings it more toward the loose end", () => {
    const widest = (share) => Math.max(...Array.from({ length: 30 }, (_, step) => Math.abs(flagSwingAt(share, step * 0.05))));
    assert.equal(widest(0), 0);
    assert.ok(widest(0.3) < widest(1));
  });
});

describe("leaves under a tree", () => {
  const EVERY_SECONDS = 1_200;
  const raking = { schedule: { hours: [[0, 24]], everyMinutes: EVERY_SECONDS / 60 }, startsIn: 50, pile: { x: 0.4, z: 0 }, sack: { x: 0.5, z: 0.5 } };
  const LEAVES = 12;
  const leafAt = createLeafFall({ id: "test", height: 2, raking });
  const leavesAt = (seconds) => Array.from({ length: LEAVES }, (_, leaf) => leafAt(leaf, seconds)).filter(Boolean);
  const lying = (seconds) => leavesAt(seconds).filter(({ y }) => y === 0);
  const RAKING_STARTS = raking.startsIn + EVERY_SECONDS;
  const RAKING_ENDS = RAKING_STARTS + RAKE_SECONDS;

  it("pile up one by one until the gardener comes", () => {
    const counts = [80, 400, 800, RAKING_STARTS - 0.01].map((seconds) => lying(seconds).length);
    assert.deepEqual(counts, [...counts].sort((a, b) => a - b));
    assert.ok(counts[0] < 3);
    assert.equal(counts.at(-1), LEAVES);
  });

  it("are gathered into the pile and put in the sack by the end of the raking", () => {
    const reachOf = (seconds) => Math.max(...lying(seconds).map(({ x, z }) => Math.hypot(x - raking.pile.x, z - raking.pile.z)));
    assert.ok(reachOf(RAKING_STARTS) > 0.5);
    assert.ok(reachOf(RAKING_STARTS + RAKE_SECONDS * RAKING_PHASES.baggingFrom) < 0.15);
    const last = leavesAt(RAKING_ENDS - 0.01);
    assert.ok(last.every(({ x, z, amount }) => amount === 0 && Math.hypot(x - raking.sack.x, z - raking.sack.z) < 0.01));
    assert.deepEqual(leavesAt(RAKING_ENDS + 0.01).filter(({ y }) => y === 0), []);
  });

  it("fall to other places the next time", () => {
    const [once, again] = [RAKING_STARTS, RAKING_STARTS + EVERY_SECONDS].map((seconds) => leafAt(0, seconds));
    assert.ok(Math.hypot(once.x - again.x, once.z - again.z) > 0.01);
  });

  it("lie still when motion is reduced", () => {
    assert.deepEqual(leavesAt(null), leavesAt(null));
    assert.ok(leavesAt(null).length > 0 && leavesAt(null).every(({ y }) => y === 0));
  });
});

describe("the rounds with work of their own", () => {
  const SLOWEST_PACE = 0.85;
  const WALK_SPEED = 1.5;
  const ROUTINE_CHECK_SECONDS = 2;
  const lengthOf = (way) => way.slice(1).reduce((sum, point, step) => sum + Math.hypot(point.x - way[step].x, point.z - way[step].z), 0);

  for (const id of ["gardener", "librarian"]) {
    for (const count of PROJECT_COUNTS) {
      it(`give the ${id} time to walk to each post before the work there starts, with ${count} projects`, () => {
        const layout = layoutHeadquarters(projectsWithPeople(count));
        const { posts } = headquartersSpots(layout).staff.find((member) => member.id === id);
        const { routeFor } = headquartersRoutes(layout);
        posts.slice(1).forEach((post, index) => {
          const from = posts[index].stop;
          const arrives = ROUTINE_CHECK_SECONDS + lengthOf([from, ...routeFor(from, post.stop)]) / (WALK_SPEED * SLOWEST_PACE);
          assert.ok(arrives <= post.seconds - post.workSeconds, `post ${index + 1}: arrives after ${arrives.toFixed(1)} of ${post.seconds.toFixed(1)}`);
        });
      });
    }
  }
});

describe("the gardener's round", () => {
  it("goes by every tree whose foot is in view, standing next to it", () => {
    const { yard } = layoutHeadquarters({});
    const behindTheWalls = ({ x, z }) => z < 0 || (x < 0 && z < 15);
    assert.deepEqual(yard.trees.filter((tree) => !tree.raking && !behindTheWalls(tree)), []);
    for (const { id, raking } of yard.trees.filter((tree) => tree.raking)) assert.ok(Math.hypot(raking.pile.x, raking.pile.z) < 0.5, id);
  });
});

describe("butterflies", () => {
  it("stay over their bed of flowers with the wings moving, and rest when motion is reduced", () => {
    const [flight] = BUTTERFLIES.map((butterfly) => ({ ...butterfly, z: 0 }));
    const seen = Array.from({ length: 60 }, (_, step) => butterflyAt(flight, step * 0.37));
    assert.ok(seen.every(({ x, y, z }) => Math.abs(x - flight.x) <= flight.reachX && Math.abs(z) <= flight.reachZ && y > 0.4));
    assert.ok(new Set(seen.map(({ wing }) => round(wing))).size > 10);
    assert.deepEqual(butterflyAt(flight, null), butterflyAt(flight, null));
  });
});

describe("trees", () => {
  it("are all of a species the yard knows how to draw", () => {
    assert.deepEqual(layoutHeadquarters({}).yard.trees.filter(({ species }) => !Object.hasOwn(TREE_SPECIES, species)), []);
  });
});
