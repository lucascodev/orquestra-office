import { settledBy } from "../domain/decided-elsewhere.js";

// A request decided in the terminal goes back with no answer: the hook then leaves it to the terminal, which already chose.
export function createReleaseDecidedElsewhere({ decisions }) {
  return function releaseDecidedElsewhere(signal) {
    const isSettled = settledBy(signal);
    return isSettled ? decisions.settleWhere(isSettled, null) : 0;
  };
}
