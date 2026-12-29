import { CONVIVENCE_SPOTS, HEADQUARTERS_ACTIVITIES, RECEPTION_WATER_SPOT, YARD_SPOTS } from "../../data/headquarters-areas.js";
import { DUTY_SPOTS } from "../../data/headquarters-east-wing.js";
import { createDailyRounds } from "../behavior/daily-rounds.js";
import { timedPosts } from "../behavior/timed-posts.js";
import { CHAIR_HIP, PUFF_HIP, SOFA_HIP, STANDING_HIP } from "../room/room-dimensions.js";
import { seatStop } from "../room/room-spots.js";
import { FACING } from "./facing.js";
import { atDepth } from "./facade-offsets.js";
import { PLAN } from "./headquarters-plan.js";

export { HEADQUARTERS_ACTIVITIES };

const POSTURES = {
  standing: { isSeat: false, hipY: STANDING_HIP },
  chair: { isSeat: true, hipY: CHAIR_HIP },
  sofa: { isSeat: true, hipY: SOFA_HIP },
  puff: { isSeat: true, hipY: PUFF_HIP },
};
const DEFAULT_POSTURE = "standing";

function stopOf({ x, z, faces, posture = DEFAULT_POSTURE, access = { x, z }, approach = [] }) {
  return { x, z, facing: FACING[faces], ...POSTURES[posture], isDesk: false, laneX: access.x, laneZ: access.z, approach };
}

const atFront = (spot, depth) => ({
  ...atDepth(spot, depth), access: atDepth(spot.access, depth), approach: (spot.approach ?? []).map((point) => atDepth(point, depth)),
});

const offsetBy = (slot) => ({ dx, dz, access, ...spot }) => ({
  ...spot, x: slot.x + dx, z: slot.z + dz, access: { x: slot.x + access.dx, z: slot.z + access.dz },
});

function placedSpots(layout) {
  const corners = layout.corners.flatMap((slot, corner) => CONVIVENCE_SPOTS[corner].map(offsetBy(slot)));
  const water = corners.length > 0 ? [] : [atFront(RECEPTION_WATER_SPOT, layout.size.D)];
  const yard = YARD_SPOTS.map((spot) => atFront(spot, layout.size.D));
  return [...PLAN.freeTimeSpots, ...corners, ...water, ...yard];
}

// Spots of a duty keep the order of the plan: the first one is the head of the line.
function dutySpots() {
  const byDuty = new Map();
  for (const spot of DUTY_SPOTS) {
    const stops = byDuty.get(spot.dutyId) ?? [];
    byDuty.set(spot.dutyId, [...stops, { id: `${spot.areaId}:${spot.dutyId}:${stops.length}`, areaId: spot.areaId, dutyId: spot.dutyId, ...stopOf(spot) }]);
  }
  return byDuty;
}

const ownPlaceOf = ({ x, z, fromFront, beyondFront }) => ({ x, z, fromFront, beyondFront });
const exitOf = (layout) => stopOf({ ...layout.yard.exit, faces: "front" });

function staffOf(layout) {
  const placed = (post) => atFront({ ...post, access: post.access ?? ownPlaceOf(post) }, layout.size.D);
  const postOf = ({ reaction, seconds = 0, workSeconds, batch, stage, ...post }) => ({ reaction, seconds, workSeconds, batch, stage, stop: stopOf(post) });
  const breakAt = (spot) => spot && postOf(placed(spot));
  return PLAN.staff.map(({ id, tag, posts, hours, lunch, rounds, lunchSpot, restSpot }) => ({
    id, tag, hours, lunch,
    rounds: rounds && createDailyRounds({ hours, ...rounds }),
    posts: timedPosts(posts.map(placed)).map(postOf),
    breaks: { lunch: breakAt(lunchSpot), resting: breakAt(restSpot), away: { reaction: "leaving", stop: exitOf(layout) } },
  }));
}

function freeTimeSpots(layout) {
  const byActivity = new Map(HEADQUARTERS_ACTIVITIES.map((id) => [id, []]));
  const counts = new Map();
  for (const spot of placedSpots(layout)) {
    const name = `${spot.areaId}:${spot.activityId}`;
    const number = counts.get(name) ?? 0;
    counts.set(name, number + 1);
    byActivity.get(spot.activityId).push({ id: `${name}:${number}`, areaId: spot.areaId, activityId: spot.activityId, ...stopOf(spot) });
  }
  return byActivity;
}

function deskStops(layout) {
  const desks = new Map();
  for (const island of layout.islands) {
    for (const seat of island.seats) if (seat.agent) desks.set(seat.agent.key, seatStop(island, seat));
  }
  return desks;
}

export function headquartersSpots(layout) {
  return {
    desks: deskStops(layout),
    freeTime: freeTimeSpots(layout),
    duties: dutySpots(),
    exit: exitOf(layout),
    arrival: stopOf({ ...layout.yard.arrival, faces: "back" }),
    staff: staffOf(layout),
    activities: HEADQUARTERS_ACTIVITIES,
  };
}
