import { CHECKOUT_STEPS, NOTIFY_STEPS, PHYSICS_STEPS } from "./text/checklists.js";

const MIN = 60_000;
const DONE = "completed";
const DOING = "in_progress";
const TO_DO = "pending";

function statusAt(index, doneCount) {
  if (index < doneCount) return DONE;
  return index === doneCount ? DOING : TO_DO;
}

const checklist = (steps, doneCount, updatedAt) => ({
  updatedAt,
  items: steps.map(([text, activeText], index) => ({ id: String(index + 1), text, status: statusAt(index, doneCount), activeText })),
});

export const notifyChecklist = (now) => checklist(NOTIFY_STEPS, 4, now - MIN / 2);
export const checkoutChecklist = (now) => checklist(CHECKOUT_STEPS, 2, now - 4 * MIN);
export const physicsChecklist = (now) => checklist(PHYSICS_STEPS, 1, now - 2 * MIN);
