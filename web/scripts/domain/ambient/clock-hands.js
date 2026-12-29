const FULL_TURN = Math.PI * 2;
const HOURS_ON_DIAL = 12;

/** How far each hand of a wall clock is turned from twelve, clockwise, at an hour from 0 to 24. */
export const clockHandsAt = (hour) => ({ hour: ((hour % HOURS_ON_DIAL) / HOURS_ON_DIAL) * FULL_TURN, minute: (hour % 1) * FULL_TURN });
