const GAP = 10;
const EDGE = 8;

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

// The card goes to the right of the tag, or to the left when it would not fit, and never leaves the window.
export function besideTag(tag, card, viewport) {
  const right = tag.right + GAP;
  const left = right + card.width <= viewport.width - EDGE ? right : tag.left - GAP - card.width;
  return {
    left: clamp(left, EDGE, viewport.width - EDGE - card.width),
    top: clamp(tag.top, EDGE, viewport.height - EDGE - card.height),
  };
}
