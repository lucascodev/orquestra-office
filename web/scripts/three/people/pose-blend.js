import { THREE } from "../kit.js";

const BLEND_SECONDS = 0.32;

const jointsOf = ({ upper, head, arms, legs }) => [upper, head, ...arms.flatMap(({ shoulder, elbow }) => [shoulder, elbow]), ...legs.flatMap(({ hip, knee }) => [hip, knee])];

/**
 * Goes from one pose to the next instead of jumping: "start" notes how the person was drawn, before the new pose is set, and
 * "finish" brings the new pose in from there for a moment after it changes.
 */
export function createPoseBlend(person) {
  const joints = jointsOf(person).map((node) => ({ node, drawn: new THREE.Quaternion(), from: new THREE.Quaternion() }));
  let drawnY = 0;
  let fromY = 0;
  let poseName = null;
  let left = 0;

  function start() {
    for (const { node, drawn } of joints) drawn.copy(node.quaternion);
    drawnY = person.root.position.y;
  }

  function finish(nextName, dt) {
    if (nextName !== poseName) {
      left = poseName === null ? 0 : BLEND_SECONDS;
      poseName = nextName;
      fromY = drawnY;
      for (const { drawn, from } of joints) from.copy(drawn);
    }
    if (left <= 0) return;
    left -= dt;
    const share = Math.min(1, Math.max(0, 1 - left / BLEND_SECONDS));
    const eased = share * share * (3 - 2 * share);
    for (const { node, from } of joints) node.quaternion.slerpQuaternions(from, node.quaternion, eased);
    person.root.position.y = fromY + (person.root.position.y - fromY) * eased;
  }

  return { start, finish };
}
