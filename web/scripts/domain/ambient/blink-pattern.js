// A null "seconds" is reduced motion, in every function of this folder: here it leaves every light on.
export function litGroups(cycles, seconds) {
  return cycles.map(({ everySeconds, offSeconds }) => seconds === null || seconds % everySeconds >= offSeconds);
}
