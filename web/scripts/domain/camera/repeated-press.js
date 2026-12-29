const REPEAT_MS = 500;
const REPEAT_REACH_PX = 8;

// The first click on an agent opens its sheet, which may move the map, and the agent itself may be walking: the second click of
// a double click, on the same spot, still means whoever the first one hit. Without a point (the keyboard), nothing repeats.
export function pressOn({ key, at, now }, previous) {
  const isRepeated = Boolean(previous?.key && previous.at && at)
    && now - previous.now < REPEAT_MS
    && Math.hypot(at.x - previous.at.x, at.y - previous.at.y) < REPEAT_REACH_PX;
  return { key: isRepeated ? previous.key : key, at, now, isRepeated };
}
