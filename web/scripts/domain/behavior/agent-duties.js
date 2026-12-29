const LINE_AFTER_MS = 30_000;
const RACKS_AFTER_MS = 10_000;
const ASKING = "asking";

// What takes someone away from the desk while still busy. A request answered within seconds never gets them up: only a wait
// that drags on sends them to stand in line at your room, and only an error that stays sends them to look at the racks.
const DUTIES = {
  needs_you: { dutyId: "yourRoom", afterMs: LINE_AFTER_MS, reactionOf: (agent) => (agent.activity === ASKING ? "askingInLine" : "permissionInLine") },
  blocked: { dutyId: "racks", afterMs: RACKS_AFTER_MS, reactionOf: () => "checkingServers" },
};

// A null "now" (reduced motion) keeps everyone at the desk, as there is no telling how long they have waited.
function dutyOf(agent, now) {
  const duty = Object.hasOwn(DUTIES, agent.status) ? DUTIES[agent.status] : null;
  if (!duty || agent.endedAt || now === null || now - agent.updatedAt < duty.afterMs) return null;
  return { dutyId: duty.dutyId, reaction: duty.reactionOf(agent) };
}

const byLongestWait = (a, b) => a.updatedAt - b.updatedAt || a.key.localeCompare(b.key);

// The one waiting the longest is at the head of each line; whoever does not fit stays where the caller had them.
export function dutyPlaces({ agents, now, spots }) {
  const places = new Map();
  const taken = new Map();
  for (const agent of [...agents].sort(byLongestWait)) {
    const duty = dutyOf(agent, now);
    if (!duty) continue;
    const position = taken.get(duty.dutyId) ?? 0;
    const stop = spots.duties.get(duty.dutyId)?.[position];
    if (!stop) continue;
    taken.set(duty.dutyId, position + 1);
    places.set(agent.key, { stop, reaction: duty.reaction, isUrgent: true, isDuty: true });
  }
  return places;
}
