const POST = 0.2;
const CHAIR = 0.5;

const around = ({ x, z }, size) => ({ x: x - size / 2, z: z - size / 2, w: size, d: size });
const chairsOf = ({ desk, seats }) => seats.map(({ cx, direction }) => around({ x: cx, z: direction === 1 ? desk.z - CHAIR / 2 : desk.z + desk.d + CHAIR / 2 }, CHAIR));

/** Everything that stands on the floor or on the grass, as rectangles. What hangs on a wall has a "y" and leaves the floor free. */
export function robotObstaclesOf({ walls, islands, decor, yard }) {
  const { fountain, sign } = yard;
  return [
    ...walls, ...islands.map(({ desk }) => desk), ...islands.flatMap(chairsOf), ...decor.filter((item) => !item.y),
    yard.path, yard.parking, sign.base, yard.bikeRack, ...yard.benches, ...yard.flowerBeds,
    around(fountain, fountain.radius * 2), ...[...yard.trees, ...yard.lampPosts, yard.flagpole].map((post) => around(post, POST)),
  ];
}
