import { SACK_AT } from "../../domain/ambient/garden-round.js";
import { rakingAt } from "../../domain/ambient/raking.js";
import { crouch, reachTo, stagger } from "./limbs.js";
import { holdHandle } from "./tools.js";

const LEFT = 0;
const RIGHT = 1;
const FLOOR = -0.9;
// The grass is a little lower than the floor of the building.
const LAWN = -0.99;
const BETWEEN_HANDS = 0.34;
const HIDDEN = 1e-4;
const FULL_TURN = Math.PI * 2;

const lerp = (from, to, share) => from + (to - from) * share;
const between0And1 = (value) => Math.min(1, Math.max(0, value));
const eased = (share) => share * share * (3 - 2 * share);
const rampOf = (value, from, to) => eased(between0And1((value - from) / (to - from)));
const mix = (a, b, share) => ({ x: lerp(a.x, b.x, share), y: lerp(a.y, b.y, share), z: lerp(a.z, b.z, share) });
const moveTo = (part, { x, y, z }) => part.position.set(x, y, z);

const RAKE_OUT = { x: 0.46, z: 0.98 };
const RAKE_IN = { x: 0.04, z: 0.46 };
const RAKE_LIFT = 0.2;
const RAKE_STANDING = { head: { x: 0.2, y: LAWN, z: 0.4 }, grip: { x: 0.1, y: 0.3, z: 0.28 } };
const RAKE_LYING = { head: { x: -0.5, y: LAWN + 0.06, z: 0.75 }, grip: { x: -0.56, y: LAWN + 0.06, z: -0.6 } };
const SACK_STANDS = { x: SACK_AT.beside, y: LAWN, z: SACK_AT.ahead };
const SACK_CARRIED = { x: 0.36, y: -0.62, z: 0.02 };
const EMPTY_SACK = 0.6;
const PILE = { x: 0, y: LAWN + 0.12, z: 0.42 };
const BENT_DOWN = 0.36;

function fillSack({ sack, body }, full) {
  sack.scale.set(1, lerp(0.75, 1, full), 1);
  body.scale.setScalar(0.42 * lerp(EMPTY_SACK, 1.05, full));
}

function leanOnHandle(person, tool, ground, t) {
  person.upper.rotation.set(0.1, -0.08, 0);
  const alongHandle = holdHandle(tool, { x: 0.2, y: ground, z: 0.4 }, { x: 0.1, y: 0.3, z: 0.28 });
  reachTo(person, RIGHT, alongHandle(0));
  reachTo(person, LEFT, alongHandle(0.09));
  person.head.rotation.set(-0.12, Math.sin(t * 0.8) * 0.35, 0);
}

function rakeStroke(person, { side, nextSide, near, lift }) {
  const across = lerp(lift > 0 ? nextSide : side, 0, near);
  person.upper.rotation.set(lerp(0.44, 0.22, near), -across * 0.28, 0);
  const head = { x: lerp(across * RAKE_OUT.x, RAKE_IN.x, near), y: LAWN + lift * RAKE_LIFT, z: lerp(RAKE_OUT.z, RAKE_IN.z, near) };
  const alongHandle = holdHandle(person.tools.garden.rake, head, { x: 0.1 + across * 0.05, y: lerp(0.2, 0.3, near), z: lerp(0.42, 0.24, near) });
  reachTo(person, RIGHT, alongHandle(0));
  reachTo(person, LEFT, alongHandle(BETWEEN_HANDS));
  stagger(person, 1 - near);
  person.head.rotation.set(0.28, across * 0.35, 0);
}

function bagLeaves(person, { bagged, toSack }) {
  const down = Math.min(rampOf(bagged, 0, 0.12), 1 - rampOf(bagged, 0.92, 1));
  const depth = BENT_DOWN * down;
  person.upper.rotation.set(0.72 * down, -0.35 * toSack * down, 0);
  crouch(person, depth);
  const mouth = { x: SACK_STANDS.x - 0.1, y: LAWN + 0.6, z: SACK_STANDS.z + 0.04 };
  const palms = mix(PILE, mouth, toSack);
  const lowered = { ...palms, y: palms.y + depth };
  reachTo(person, LEFT, { ...lowered, x: lowered.x - 0.1 });
  reachTo(person, RIGHT, { ...lowered, x: lowered.x + 0.1 });
  person.head.rotation.set(0.2, 0, 0);
  const { rake, sack } = person.tools.garden;
  const raised = ({ x, y, z }) => ({ x, y: y + depth, z });
  holdHandle(rake, raised(mix(RAKE_STANDING.head, RAKE_LYING.head, down)), raised(mix(RAKE_STANDING.grip, RAKE_LYING.grip, down)));
  moveTo(sack, raised(SACK_STANDS));
}

const SWEEP_SECONDS = 1.9;
const SWEEP_WIDTH = 0.4;
const SWEEP_ROUND = 13;
const SWEEP_REST_FROM = 10.5;

function puffDust(puffs, t, isSweeping) {
  puffs.forEach((puff, index) => {
    const life = (t / SWEEP_SECONDS + index / puffs.length) % 1;
    const side = index % 2 ? 1 : -1;
    puff.scale.setScalar(isSweeping ? Math.max(HIDDEN, Math.sin(life * Math.PI) * 0.9) : HIDDEN);
    moveTo(puff, { x: side * (0.24 + life * 0.3), y: FLOOR + 0.04 + life * 0.16, z: 0.72 + ((index * 0.37) % 0.3) });
    puff.rotation.set(life * 2, index, life);
  });
}

const SPOUT_REACH = { rest: { x: 0.3, y: -0.12, z: 0.12 }, pour: { x: 0.2, y: 0.2, z: 0.36 } };
const WATERING_ROUND = 7.5;
const POUR_TILT = 0.62;

function dropWater({ mouth, drops, can }, t, flow) {
  can.updateMatrix();
  mouth.parent.updateMatrix();
  const from = mouth.position.clone().applyMatrix4(mouth.parent.matrix).applyMatrix4(can.matrix);
  drops.forEach((drop, index) => {
    const fall = (t * 1.9 + index / drops.length) % 1;
    drop.scale.setScalar(flow > 0.6 ? 1 - fall * 0.3 : HIDDEN);
    moveTo(drop, { x: from.x + ((index % 3) - 1) * 0.03, y: from.y - fall * fall * 0.42, z: from.z + fall * 0.1 });
  });
}

const GLASS = 0.47;
const WIPE_ROUND = 11;
const SPRAY_UNTIL = 1.6;
const STEP_BACK_FROM = 9;

function sprayGlass(spray, t, isSpraying, nozzle) {
  spray.forEach((drop, index) => {
    const share = (t * 2.4 + index / spray.length) % 1;
    drop.scale.setScalar(isSpraying ? 1 : HIDDEN);
    moveTo(drop, { x: nozzle.x + (index - 1.5) * 0.05 * share, y: nozzle.y + 0.02 + ((index % 2) - 0.5) * 0.1 * share, z: lerp(nozzle.z + 0.1, GLASS, share) });
  });
}

export const WORK_POSES = {
  raking: (person, t) => {
    const { elapsed = null, seconds = 1 } = person.work ?? {};
    const work = rakingAt(elapsed, seconds);
    const { garden } = person.tools;
    moveTo(garden.sack, SACK_STANDS);
    fillSack(garden, work.bagged ?? 0);
    if (work.phase === "waiting") leanOnHandle(person, garden.rake, LAWN, t);
    else if (work.phase === "raking") rakeStroke(person, work.stroke);
    else bagLeaves(person, work);
  },
  sweeping: (person, t) => {
    const { broom, puffs } = person.tools.sweeping;
    const at = t % SWEEP_ROUND;
    const isResting = at > SWEEP_REST_FROM;
    puffDust(puffs, t, !isResting);
    if (isResting) {
      leanOnHandle(person, broom, FLOOR, t);
      return;
    }
    const swing = Math.sin((at / SWEEP_SECONDS) * FULL_TURN);
    const lift = Math.max(0, Math.cos((at / SWEEP_SECONDS) * FULL_TURN)) * 0.05;
    person.upper.rotation.set(0.3, swing * 0.3, 0);
    const head = { x: swing * SWEEP_WIDTH, y: FLOOR + lift, z: 0.76 - Math.abs(swing) * 0.1 };
    const alongHandle = holdHandle(broom, head, { x: 0.06 - swing * 0.08, y: 0.3, z: 0.24 });
    reachTo(person, RIGHT, alongHandle(0));
    reachTo(person, LEFT, alongHandle(BETWEEN_HANDS));
    stagger(person, (swing + 1) / 2);
    person.head.rotation.set(0.26, swing * 0.15, 0);
  },
  wipingGlass: (person, t) => {
    const { cloth, bottle, spray } = person.tools.cleaning;
    const at = t % WIPE_ROUND;
    const isSpraying = at < SPRAY_UNTIL;
    const nozzle = isSpraying ? { x: -0.14, y: 0.42, z: 0.24 } : { x: -0.3, y: -0.06, z: 0.08 };
    const away = rampOf(at, STEP_BACK_FROM, STEP_BACK_FROM + 0.5) * (1 - rampOf(at, WIPE_ROUND - 0.5, WIPE_ROUND));
    const working = rampOf(at, SPRAY_UNTIL - 0.3, SPRAY_UNTIL + 0.3) * (1 - away);
    const circle = at * 4.2;
    const onGlass = { x: 0.06 + Math.sin(at * 0.7) * 0.2 + Math.cos(circle) * 0.1, y: 0.46 + Math.cos(at * 0.45) * 0.12 + Math.sin(circle) * 0.1, z: GLASS - 0.03 };
    const palm = mix({ x: 0.3, y: 0.02, z: 0.16 }, onGlass, working);
    person.upper.rotation.set(lerp(-0.06, 0.14, working), Math.sin(at * 0.7) * -0.1 * working, 0);
    reachTo(person, RIGHT, palm);
    reachTo(person, LEFT, nozzle);
    moveTo(cloth, palm);
    moveTo(bottle, nozzle);
    sprayGlass(spray, t, isSpraying, nozzle);
    person.head.rotation.set(away > 0.5 ? 0.02 : -0.04, away > 0.5 ? Math.sin(t * 1.6) * 0.3 : onGlass.x * 0.5, away * 0.12);
  },
  watering: (person, t) => {
    const at = t % WATERING_ROUND;
    const flow = rampOf(at, 0.4, 1.3) * (1 - rampOf(at, 5, 5.8));
    const { can } = person.tools.watering;
    const palm = mix(SPOUT_REACH.rest, SPOUT_REACH.pour, flow);
    palm.x += Math.sin(at * 1.4) * 0.09 * flow;
    person.upper.rotation.set(0.06 + 0.16 * flow, 0, 0);
    reachTo(person, RIGHT, palm);
    reachTo(person, LEFT, { x: -0.3, y: 0.02, z: 0.08 });
    moveTo(can, palm);
    can.rotation.set(POUR_TILT * flow, 0, 0);
    dropWater(person.tools.watering, t, flow);
    person.head.rotation.set(0.14 + 0.16 * flow, flow > 0.5 ? 0 : Math.sin(t * 1.1) * 0.25, 0);
  },
  handlingBooks: (person, t) => {
    const { left = null, right = null, lean = 0 } = person.hands ?? {};
    person.upper.rotation.x = lean;
    if (left) reachTo(person, LEFT, left);
    if (right) reachTo(person, RIGHT, right);
    const looksAt = right ?? left;
    person.head.rotation.set(looksAt ? Math.max(-0.35, Math.min(0.35, (0.5 - looksAt.y) * 0.7)) : -0.08, looksAt ? looksAt.x * 0.4 : Math.sin(t * 0.9) * 0.4, 0);
  },
};

const SHOULDER_GRIP = { x: 0.25, y: 0.14, z: 0.42 };
const OVER_THE_SHOULDER = { x: 0.31, y: 1.02, z: -0.66 };
const onSide = (side, { x, y, z }) => ({ x: side === LEFT ? -x : x, y, z });

function onTheShoulder(person, tool, side) {
  const alongHandle = holdHandle(tool, onSide(side, OVER_THE_SHOULDER), onSide(side, SHOULDER_GRIP));
  reachTo(person, side, alongHandle(0.02));
}

function hideAll(bits) {
  for (const bit of bits) bit.scale.setScalar(HIDDEN);
}

// How each thing is taken along on a walk, over the swing of the arms.
export const CARRYING = {
  rake: (person) => {
    const { garden } = person.tools;
    onTheShoulder(person, garden.rake, LEFT);
    fillSack(garden, 0.5);
    moveTo(garden.sack, SACK_CARRIED);
    reachTo(person, RIGHT, { x: SACK_CARRIED.x, y: SACK_CARRIED.y + 0.5, z: SACK_CARRIED.z + 0.02 });
  },
  broom: (person) => {
    onTheShoulder(person, person.tools.sweeping.broom, RIGHT);
    hideAll(person.tools.sweeping.puffs);
  },
  cloth: (person) => {
    const { cloth, bottle, spray } = person.tools.cleaning;
    const palm = { x: 0.3, y: 0.02, z: 0.14 };
    const other = { x: -0.31, y: -0.04, z: 0.1 };
    reachTo(person, RIGHT, palm);
    reachTo(person, LEFT, other);
    moveTo(cloth, palm);
    moveTo(bottle, other);
    hideAll(spray);
  },
  can: (person) => {
    const { can, drops } = person.tools.watering;
    const palm = { x: 0.31, y: -0.08, z: 0.06 };
    reachTo(person, RIGHT, palm);
    moveTo(can, palm);
    can.rotation.set(0, 0, 0);
    hideAll(drops);
  },
  books: (person) => {
    const { left = null } = person.hands ?? {};
    if (left) reachTo(person, LEFT, left);
  },
};

