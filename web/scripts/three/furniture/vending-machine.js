import { HEADQUARTERS_PALETTE } from "../../data/headquarters-palette.js";
import { box, shade } from "../kit.js";
import { DARK, facingGroup, METAL } from "./parts.js";

const SNACKS = ["#f2c94c", "#47b85e", "#4fb7e8", "#ff7aa8", "#f07a4a", "#b28cff"];
const WINDOW = "#1b2330";
const SHELVES = 4;
const PER_SHELF = 4;
const KEYPAD_WIDTH = 0.2;
const SIGN = "#ffe9a8";

export function vendingMachine(parent, item) {
  const { g, width, depth } = facingGroup(parent, item);
  const color = HEADQUARTERS_PALETTE.furniture.vendingMachine;
  const front = depth / 2;
  box(g, [width, item.height, depth], [-width / 2, 0, -front], color);
  box(g, [width - 0.1, 0.14, 0.012], [-width / 2 + 0.05, item.height - 0.2, front], SIGN, { glow: true });
  const windowWidth = width - KEYPAD_WIDTH - 0.12;
  const windowHeight = item.height - 0.8;
  box(g, [windowWidth, windowHeight, 0.012], [-width / 2 + 0.06, 0.52, front], WINDOW, { shadow: false });
  for (let shelf = 0; shelf < SHELVES; shelf += 1) {
    const y = 0.56 + shelf * (windowHeight / SHELVES);
    box(g, [windowWidth, 0.015, 0.014], [-width / 2 + 0.06, y - 0.02, front], METAL, { shadow: false });
    for (let slot = 0; slot < PER_SHELF; slot += 1) {
      const snack = SNACKS[(shelf * PER_SHELF + slot) % SNACKS.length];
      box(g, [windowWidth / PER_SHELF - 0.03, 0.14, 0.014], [-width / 2 + 0.075 + slot * (windowWidth / PER_SHELF), y, front + 0.004], snack, { shadow: false });
    }
  }
  box(g, [KEYPAD_WIDTH - 0.04, 0.3, 0.012], [width / 2 - KEYPAD_WIDTH, 1.05, front], shade(color, -0.4), { shadow: false });
  box(g, [0.1, 0.05, 0.016], [width / 2 - KEYPAD_WIDTH + 0.03, 1.26, front], "#47e09b", { glow: true });
  box(g, [windowWidth, 0.2, 0.012], [-width / 2 + 0.06, 0.2, front], DARK, { shadow: false });
}
