import { dutyPlaces } from "./agent-duties.js";
import {
  AT_DESK_WITH_NOTHING_TO_DO, busyReactionOf, freeTimePreferences, freeTimeReaction, HANDING_OVER, isHandingOver, isWindingDown, JUST_FINISHED,
} from "./agent-reactions.js";
import { PAIR_GAME, wishesWithGamePairs } from "./game-pairs.js";
import { besideDeskStop } from "../room/room-spots.js";

const NO_PREVIOUS = new Map();

const byKey = (a, b) => a.key.localeCompare(b.key);
const freeSinceOf = (agent, freeSince) => freeSince.get(agent.key) ?? agent.updatedAt;

function fixedPlaceOf(agent, now, spots, freeSince) {
  const desk = spots.desks.get(agent.key);
  const busy = busyReactionOf(agent);
  if (busy) {
    const isLeaving = busy === "leaving";
    return { stop: isLeaving ? spots.exit : desk, reaction: busy, isUrgent: !isLeaving };
  }
  if (isWindingDown(agent, now, freeSinceOf(agent, freeSince))) return { stop: desk, reaction: JUST_FINISHED, isUrgent: false };
  return null;
}

const freeTimePlace = (spot) => ({ stop: spot, reaction: freeTimeReaction(spot.activityId), isUrgent: false, isFreeTime: true });
const atDeskWithNothingToDo = (desk) => ({ stop: desk, reaction: AT_DESK_WITH_NOTHING_TO_DO, isUrgent: false });
const firstOffered = (wish, spots) => wish.find((activity) => (spots.freeTime.get(activity)?.length ?? 0) > 0);

// Someone on a spot, or on the way to it, keeps it while that activity is still their first choice.
function keptSpot(previousPlace, wish, spots, spotsById) {
  const spot = spotsById.get(previousPlace?.stop?.id);
  return spot && spot.activityId === firstOffered(wish, spots) ? spot : null;
}

// Own spot first, then one nobody else was on, so a newcomer with a smaller key does not take the spot of someone already on it.
function firstFreeSpot(key, wish, spots, taken, holders) {
  const isHeldByOther = (spot) => holders.has(spot.id) && holders.get(spot.id) !== key;
  for (const activity of wish) {
    const free = (spots.freeTime.get(activity) ?? []).filter((spot) => !taken.has(spot.id));
    if (free.length > 0) return free.find((spot) => holders.get(spot.id) === key) ?? free.find((spot) => !isHeldByOther(spot)) ?? free[0];
  }
  return null;
}

function holdersOf(wishes, previous) {
  const holders = new Map();
  for (const key of wishes.keys()) {
    const id = previous.get(key)?.stop?.id;
    if (id !== undefined) holders.set(id, key);
  }
  return holders;
}

// Whoever was already on a spot chooses before newcomers, so an activity with a single spot is not taken from under them.
function holdersFirst(wishes, holders) {
  const holderKeys = new Set(holders.values());
  const entries = [...wishes];
  return [...entries.filter(([key]) => holderKeys.has(key)), ...entries.filter(([key]) => !holderKeys.has(key))];
}

function placeFreeTime(wishes, spots, previous) {
  const spotsById = new Map([...spots.freeTime.values()].flat().map((spot) => [spot.id, spot]));
  const holders = holdersOf(wishes, previous);
  const taken = new Set();
  const places = new Map();
  for (const [key, wish] of wishes) {
    const kept = keptSpot(previous.get(key), wish, spots, spotsById);
    if (!kept || taken.has(kept.id)) continue;
    taken.add(kept.id);
    places.set(key, freeTimePlace(kept));
  }
  for (const [key, wish] of holdersFirst(wishes, holders)) {
    if (places.has(key)) continue;
    const spot = firstFreeSpot(key, wish, spots, taken, holders);
    if (spot) taken.add(spot.id);
    places.set(key, spot ? freeTimePlace(spot) : atDeskWithNothingToDo(spots.desks.get(key)));
  }
  return places;
}

const withMatchSince = (places, matchSince) =>
  new Map([...places].map(([key, place]) => [key, place.stop?.activityId === PAIR_GAME ? { ...place, matchSince } : place]));

function handoffPlace(parentPlace, ownDesk) {
  const parentDesk = parentPlace?.stop;
  if (!parentDesk?.isDesk) return null;
  const side = (ownDesk?.x ?? parentDesk.x) >= parentDesk.x ? 1 : -1;
  return { stop: besideDeskStop(parentDesk, side), reaction: HANDING_OVER, isUrgent: false };
}

// One pass for every agent of every project over the same catalog: a spot goes to one person at a time, ties broken by key.
export function placeAgents({ agents, now, spots, freeSince, previous = NO_PREVIOUS }) {
  const ordered = [...agents].sort(byKey);
  const fixed = new Map();
  const wishes = new Map();
  for (const agent of ordered) {
    const place = fixedPlaceOf(agent, now, spots, freeSince);
    if (place) fixed.set(agent.key, place);
    else wishes.set(agent.key, freeTimePreferences(agent, now, freeSinceOf(agent, freeSince), spots.activities));
  }
  const paired = wishesWithGamePairs(wishes, { seatCount: spots.freeTime.get(PAIR_GAME)?.length ?? 0, previous, now });
  const free = withMatchSince(placeFreeTime(paired.wishes, spots, previous), paired.matchSince);
  const duties = dutyPlaces({ agents: ordered, now, spots });
  const places = new Map(ordered.map((agent) => [agent.key, duties.get(agent.key) ?? fixed.get(agent.key) ?? free.get(agent.key)]));
  for (const agent of agents) {
    const handoff = isHandingOver(agent, now) ? handoffPlace(places.get(agent.parentKey), spots.desks.get(agent.key)) : null;
    if (handoff) places.set(agent.key, handoff);
  }
  return places;
}
