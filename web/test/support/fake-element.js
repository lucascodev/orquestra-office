// Just enough of an element for a dialog's module: it keeps what was drawn and its handlers, so a test can use it like a
// person would.
export function fakeElement() {
  return {
    innerHTML: "", textContent: "", value: "", disabled: false, dataset: {}, handlers: {}, focusCount: 0,
    classList: { toggle: (name, isOn) => isOn },
    querySelector: () => null,
    querySelectorAll: () => [],
    addEventListener(type, handler) { this.handlers[type] = handler; },
    setAttribute() {},
    focus() { this.focusCount += 1; },
  };
}

export function fakeDialogOf(partOf) {
  const parts = {};
  const dialog = {
    ...fakeElement(), open: false,
    querySelector(selector) {
      const name = partOf(selector);
      parts[name] ??= fakeElement();
      return parts[name];
    },
    showModal() { this.open = true; },
    close() { this.open = false; },
  };
  return { dialog, parts };
}

// A click on something inside: closest finds it only for the attribute it has.
export const clickOn = (attribute, dataset, extra = {}) => ({
  preventDefault() {}, target: { closest: (selector) => (selector === `[${attribute}]` || selector === "button" ? { dataset, ...extra } : null) },
});
