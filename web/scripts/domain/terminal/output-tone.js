import { BAD_OUTPUT, GOOD_OUTPUT, OUTPUT_TONE } from "../../data/output-tones.js";

// Only marks a line that says so itself; a line that merely mentions a failure count, like "0 failed", stays plain.
export function outputToneOf(line) {
  if (BAD_OUTPUT.test(line)) return OUTPUT_TONE.BAD;
  return GOOD_OUTPUT.test(line) ? OUTPUT_TONE.GOOD : null;
}
