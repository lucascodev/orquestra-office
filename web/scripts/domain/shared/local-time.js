export const HOUR_SECONDS = 3_600;
export const DAY_SECONDS = 86_400;

/** Seconds counted on the viewer's own clock on the wall, so that whole days start at the viewer's midnight. */
export const localSecondsAt = (ms) => ms / 1000 - new Date(ms).getTimezoneOffset() * 60;

export const dayOf = (localSeconds) => Math.floor(localSeconds / DAY_SECONDS);
export const secondsOfDay = (localSeconds) => localSeconds - dayOf(localSeconds) * DAY_SECONDS;
/** From 0 to 24, with the minutes as a fraction. */
export const hourOf = (localSeconds) => secondsOfDay(localSeconds) / HOUR_SECONDS;

const twoDigits = (value) => String(value).padStart(2, "0");
/** As a clock on a screen shows it: 09:05. */
export const clockAt = (localSeconds) => `${twoDigits(Math.floor(hourOf(localSeconds)))}:${twoDigits(Math.floor(secondsOfDay(localSeconds) / 60) % 60)}`;
