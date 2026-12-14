export const OUTPUT_TONE = Object.freeze({ BAD: "bad", GOOD: "good" });

// Words and marks that tell, in most test runners and build tools, that a line of output went wrong or went fine.
export const BAD_OUTPUT = /(^|\s)(✖|✗|×|FAIL(ED)?|ERROR|error(\[|:)|Error:|panicked|Traceback|not ok\b)/;
export const GOOD_OUTPUT = /(^|\s)(✔|✓|PASS(ED)?\b|ok\b|test result: ok)/;
