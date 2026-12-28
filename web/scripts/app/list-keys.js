const STEP_OF_KEY = { ArrowDown: 1, ArrowUp: -1 };

// Down from the search goes into the list; the arrows walk it, and up from the first item goes back to the search.
export function listenForListKeys({ list, search, itemSelector }) {
  function walk(event, step) {
    const items = [...list.querySelectorAll(itemSelector)];
    const next = items[items.indexOf(event.target.closest(itemSelector)) + step] ?? (step < 0 ? search : null);
    if (!next) return;
    event.preventDefault();
    next.focus();
  }

  list.addEventListener("keydown", (event) => {
    const step = STEP_OF_KEY[event.key];
    if (step) walk(event, step);
  });
  search.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowDown") return;
    event.preventDefault();
    list.querySelector(itemSelector)?.focus();
  });
}
