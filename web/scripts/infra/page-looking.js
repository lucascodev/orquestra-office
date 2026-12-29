/** The person has this tab in front of them, not just open behind something else. */
export const isLooking = () => document.visibilityState === "visible" && document.hasFocus();

export function onLookingChange(listener) {
  for (const change of ["focus", "blur"]) window.addEventListener(change, listener);
  document.addEventListener("visibilitychange", listener);
}
