import { ROBOT_RADIUS } from "../../data/headquarters-ambient.js";
import { turnedTowards } from "../behavior/gait.js";
import { crossesRect } from "../navigation/segment-crossing.js";

const STANDING_REACH = ROBOT_RADIUS + 0.26;
// Someone on the move gets more room, because by the time the robot is there the person is somewhere else.
const WALKING_REACH = ROBOT_RADIUS + 0.5;
const NOTICED_WITHIN = 2.4;
const LOOK_AHEAD = 1.3;
const LOOK_STEP = 0.13;
const DODGE_STEP = 0.13;
const WIDEST_DODGE = 1.04;
const CHANGING_SIDES_COST = 0.6;
// Back in line with the base before getting to it.
const DODGE_PER_DISTANCE_LEFT = 0.6;
const TURN_SPEED = 5;
// Back on the base it turns round on the spot, to be ready to leave.
const PARKING_TURN_SPEED = 1.6;
const STILL = 1e-5;
// A page left in the background comes back to a robot that went on without being watched.
const UNWATCHED_SECONDS = 5;

const DODGES = Array.from({ length: Math.round(WIDEST_DODGE / DODGE_STEP) * 2 + 1 }, (_, index) => {
  const steps = index - Math.round(WIDEST_DODGE / DODGE_STEP);
  return steps === 0 ? 0 : steps * DODGE_STEP;
});
const distanceBetween = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const clamp = (value, limit) => Math.max(-limit, Math.min(limit, value));

/**
 * Drives a robot along its laps among people. It goes round whoever stands on the way when there is room beside them, waits
 * when there is none, and only leaves the base again on the next lap of its schedule. Unlike the rest of the ambient life it
 * depends on what happened before, since nobody can tell in advance where people will be.
 */
export function createRobotDrive({ speed, facing, round: { lap, lastAt, placeAt }, obstacles }) {
  const state = { round: 0, travelled: lap, dodge: 0, heading: facing, seconds: null, isWaiting: false };

  const isOpen = (at) => obstacles.every((rect) => !crossesRect(at, at, rect, ROBOT_RADIUS));

  // Whoever is already too close, having walked up to the robot, does not hold it as long as it moves away.
  function keepsAway(at, here, people) {
    return people.every((person) => {
      const distance = distanceBetween(at, person);
      return distance >= (person.isWalking ? WALKING_REACH : STANDING_REACH) || distance > distanceBetween(here, person);
    });
  }

  function isLaneClear(dodge, here, people) {
    for (let ahead = LOOK_STEP; ahead <= LOOK_AHEAD && state.travelled + ahead < lap; ahead += LOOK_STEP) {
      const at = placeAt(state.round, state.travelled + ahead, dodge);
      if (!keepsAway(at, here, people) || (dodge !== 0 && !isOpen(at))) return false;
    }
    return true;
  }

  function chosenDodge(here, people) {
    if (people.length === 0 && state.dodge === 0) return 0;
    const costOf = (dodge) => Math.abs(dodge) + Math.abs(dodge - state.dodge) * CHANGING_SIDES_COST;
    const widest = (lap - state.travelled) * DODGE_PER_DISTANCE_LEFT;
    const options = DODGES.filter((dodge) => Math.abs(dodge) <= widest).sort((a, b) => costOf(a) - costOf(b));
    return options.find((dodge) => isLaneClear(dodge, here, people)) ?? null;
  }

  function move(reach, people) {
    const here = placeAt(state.round, state.travelled, state.dodge);
    const near = people.filter((person) => distanceBetween(person, here) < NOTICED_WITHIN);
    const target = chosenDodge(here, near);
    if (target === null) return;
    const isFree = (travelled, dodge) => {
      const at = placeAt(state.round, travelled, dodge);
      return keepsAway(at, here, near) && (dodge === 0 || isOpen(at));
    };
    const aside = clamp(target - state.dodge, reach);
    const forward = Math.sqrt(Math.max(0, reach ** 2 - aside ** 2));
    const steps = [[forward, aside], [0, aside], [reach, 0]];
    const step = steps.find(([ahead, side]) => ahead + Math.abs(side) > STILL && isFree(state.travelled + ahead, state.dodge + side));
    if (!step) return;
    state.travelled = Math.min(lap, state.travelled + step[0]);
    state.dodge += step[1];
  }

  function setOut(seconds) {
    const { number, elapsed } = lastAt(seconds);
    const isUnwatched = state.seconds === null || Math.abs(seconds - state.seconds) > UNWATCHED_SECONDS;
    if (isUnwatched) Object.assign(state, { round: number, travelled: Math.min(lap, elapsed * speed), dodge: 0 });
    else if (state.travelled >= lap && number > state.round) Object.assign(state, { round: number, travelled: 0, dodge: 0 });
    return isUnwatched ? 0 : Math.max(0, seconds - state.seconds);
  }

  const shown = () => ({ ...placeAt(state.round, state.travelled, state.dodge), heading: state.heading, round: state.round, travelled: state.travelled, isWaiting: state.isWaiting });

  /** "people" are { x, z, isWalking }. */
  return function driveTo(seconds, people) {
    const elapsed = setOut(seconds);
    const isDocked = state.travelled >= lap;
    const from = placeAt(state.round, state.travelled, state.dodge);
    if (!isDocked && elapsed > 0) move(speed * elapsed, people);
    state.seconds = seconds;
    const to = placeAt(state.round, state.travelled, state.dodge);
    const isMoving = distanceBetween(from, to) > STILL;
    state.isWaiting = !isDocked && !isMoving && elapsed > 0;
    if (isMoving) state.heading = turnedTowards(state.heading, Math.atan2(to.x - from.x, to.z - from.z), TURN_SPEED * elapsed);
    else if (isDocked) state.heading = turnedTowards(state.heading, facing, PARKING_TURN_SPEED * elapsed);
    return shown();
  };
}
