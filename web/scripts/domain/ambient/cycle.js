const wrap = (value, length) => ((value % length) + length) % length;

export const cycleShare = (seconds, everySeconds, offset = 0) => wrap((seconds ?? 0) / everySeconds + offset, 1);
