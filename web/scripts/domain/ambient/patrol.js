const TURN_DISTANCE = 0.35;
const FULL_TURN = Math.PI * 2;

const headingOf = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);
const shortestTurn = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

const legsOf = (path) => path.map((from, index) => {
  const to = path[(index + 1) % path.length];
  return { from, to, length: Math.hypot(to.x - from.x, to.z - from.z), heading: headingOf(from, to) };
});

export const lapOf = (path) => legsOf(path).reduce((sum, leg) => sum + leg.length, 0);

export function straightsOf(path, margin) {
  let start = 0;
  return legsOf(path).flatMap(({ from, length }) => {
    const straight = { start: start + margin, length: length - margin * 2, sway: from.sway };
    start += length;
    return straight.length > 0 && !from.isBareFloor ? [straight] : [];
  });
}

function headingInto(leg, previous, travelled) {
  if (travelled >= TURN_DISTANCE) return leg.heading;
  return (leg.heading - shortestTurn(previous.heading, leg.heading) * (1 - travelled / TURN_DISTANCE)) % FULL_TURN;
}

export function placeAlong(path, distance) {
  const legs = legsOf(path);
  const lap = legs.reduce((sum, leg) => sum + leg.length, 0);
  let left = lap > 0 ? distance % lap : 0;
  for (const [index, leg] of legs.entries()) {
    if (left < leg.length) {
      const share = left / leg.length;
      const heading = headingInto(leg, legs.at(index - 1), left);
      return { x: leg.from.x + (leg.to.x - leg.from.x) * share, z: leg.from.z + (leg.to.z - leg.from.z) * share, heading };
    }
    left -= leg.length;
  }
  return { x: path[0].x, z: path[0].z, heading: legs[0].heading };
}
