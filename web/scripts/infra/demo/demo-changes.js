const MIN = 60_000;
const COLLISION = "src/physics/collision.ts";
const ADDED = "+";
const REMOVED = "-";

// Who changed what in the example office. The two sessions of the platformer are in the same file, to show the warning.
const CHANGES = {
  "claude:a1": [
    { path: "collector/src/notify/notify-queue.js", isNew: true, minutesAgo: 24, hunks: [{ oldStart: 0, newStart: 1, lines: [
      "+const QUEUE_LIMIT = 50;", "+", "+export function createNotifyQueue({ send }) {", "+  const waiting = [];", "+", "+  function add(notice) {",
      "+    waiting.push(notice);", "+    if (waiting.length > QUEUE_LIMIT) waiting.shift();", "+  }", "+", "+  return { add, flush: () => waiting.splice(0).forEach(send) };", "+}",
    ] }] },
    { path: "collector/src/office/office-store.js", minutesAgo: 6, hunks: [
      { oldStart: 41, newStart: 41, lines: ["   function apply(event) {", "-    listeners.forEach((listener) => listener());", "+    if (!event) return;", "+    queue.add(event);", "   }"] },
      { oldStart: 88, newStart: 89, lines: ["   return {", "     apply,", "+    flush: queue.flush,", "   };"] },
    ] },
  ],
  "claude:c1": [
    { path: "src/checkout/total.ts", minutesAgo: 9, hunks: [{ oldStart: 12, newStart: 12, lines: [
      " export function totalOf(items: Item[]) {", "-  return items.reduce((sum, item) => sum + item.price, 0);", "+  return items.reduce((sum, item) => sum + item.price * item.quantity, 0);", " }",
    ] }] },
  ],
  "claude:d1": [
    { path: COLLISION, minutesAgo: 11, hunks: [{ oldStart: 30, newStart: 30, lines: [" const GRAVITY = 0.6;", "-const MAX_FALL = 12;", "+const MAX_FALL = 14;", " "] }] },
  ],
  "claude:d2": [
    { path: "src/physics/collision.test.ts", isNew: true, minutesAgo: 18, hunks: [{ oldStart: 0, newStart: 1, lines: [
      "+import { resolve } from \"./collision\";", "+", "+test(\"stops on the platform\", () => {", "+  expect(resolve(falling, platform).y).toBe(platform.top);", "+});",
    ] }] },
    { path: COLLISION, minutesAgo: 4, hunks: [{ oldStart: 52, newStart: 52, lines: [
      " export function resolve(body: Body, platform: Platform) {", "-  if (body.y > platform.top) body.y = platform.top;", "+  const isFalling = body.speedY > 0;", "+  if (isFalling && body.y > platform.top) return land(body, platform);", "   return body;", " }",
    ] }] },
  ],
};
const CONFLICTS = {
  "claude:d1": [{ path: COLLISION, withAgentKeys: ["claude:d2"], minutesAgo: 4 }],
  "claude:d2": [{ path: COLLISION, withAgentKeys: ["claude:d1"], minutesAgo: 4 }],
};

const countOf = (hunks, marker) => hunks.flatMap(({ lines }) => lines).filter((line) => line.startsWith(marker)).length;
const sumOf = (files, field) => files.reduce((total, file) => total + file[field], 0);

/** What the collector answers for one agent: its files, the last one touched first. */
export function demoChangesOf(agentKey, now) {
  return (CHANGES[agentKey] ?? []).map(({ path, isNew = false, minutesAgo, hunks }) => {
    const at = now - minutesAgo * MIN;
    return { path, isNew, added: countOf(hunks, ADDED), removed: countOf(hunks, REMOVED), lastAt: at, changes: [{ at, agentKey, hunks, isClipped: false }] };
  }).sort((a, b) => b.lastAt - a.lastAt);
}

export function demoChangeSummaries(projects, now) {
  const isHere = (agentKey) => Object.values(projects).some((project) => Object.hasOwn(project.agents, agentKey));
  return Object.fromEntries(Object.keys(CHANGES).filter(isHere).map((agentKey) => {
    const files = demoChangesOf(agentKey, now);
    const conflicts = (CONFLICTS[agentKey] ?? []).map(({ path, withAgentKeys, minutesAgo }) => ({ path, withAgentKeys, at: now - minutesAgo * MIN }));
    return [agentKey, { files: files.length, added: sumOf(files, "added"), removed: sumOf(files, "removed"), conflicts }];
  }));
}
