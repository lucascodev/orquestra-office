import { THREE } from "../kit.js";

const SHOULDER = { x: 0.25, y: 0.42 };
const UPPER_ARM = 0.22;
const TO_THE_PALM = 0.29;
const LONGEST = UPPER_ARM + TO_THE_PALM - 0.004;
const SHORTEST = 0.12;
const LEG = 0.84;
const DEEPEST_CROUCH = 0.6;

const wanted = new THREE.Vector3();
const bent = new THREE.Vector3();
const lean = new THREE.Quaternion();

export function arm(person, side, shoulderX, elbowX, shoulderZ = 0) {
  const joint = person.arms[side];
  joint.shoulder.rotation.set(shoulderX, 0, shoulderZ);
  joint.elbow.rotation.x = elbowX;
}

/**
 * Puts the palm of one hand on a point, measured from the hips, bending the elbow as much as it takes; out of reach, the arm
 * points at it. The torso must already be leaning the way it will be.
 */
export function reachTo(person, side, { x, y, z }) {
  wanted.set(x, y, z).applyQuaternion(lean.copy(person.upper.quaternion).invert());
  wanted.x -= side === 0 ? -SHOULDER.x : SHOULDER.x;
  wanted.y -= SHOULDER.y;
  const distance = Math.min(LONGEST, Math.max(SHORTEST, wanted.length()));
  const bend = Math.acos(THREE.MathUtils.clamp((distance ** 2 - UPPER_ARM ** 2 - TO_THE_PALM ** 2) / (2 * UPPER_ARM * TO_THE_PALM), -1, 1));
  bent.set(0, -(UPPER_ARM + TO_THE_PALM * Math.cos(bend)), TO_THE_PALM * Math.sin(bend)).normalize();
  const { shoulder, elbow } = person.arms[side];
  shoulder.quaternion.setFromUnitVectors(bent, wanted.normalize());
  elbow.rotation.x = -bend;
}

// The feet stay where they are: the hips go down as the knees bend.
export function crouch(person, depth) {
  const down = Math.min(DEEPEST_CROUCH, depth);
  const angle = Math.acos((LEG - down) / LEG);
  person.root.position.y -= down;
  for (const leg of person.legs) {
    leg.hip.rotation.x = -angle;
    leg.knee.rotation.x = angle * 2;
  }
}

// One foot ahead of the other, with the weight going from one to the other.
export function stagger(person, weight = 0) {
  const [left, right] = person.legs;
  left.hip.rotation.x = -0.3 - weight * 0.1;
  left.knee.rotation.x = 0.22 + weight * 0.12;
  right.hip.rotation.x = 0.2 - weight * 0.08;
  right.knee.rotation.x = 0.14;
}
