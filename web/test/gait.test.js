import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { gaitAt, strideOver, turnedTowards } from "../scripts/domain/behavior/gait.js";

const LEG = 0.84;
const STEP = 0.005;

describe("walking", () => {
  for (const pace of [0.85, 1, 1.15, 2.4]) {
    it(`keeps the foot on the floor where it was put, at pace ${pace}`, () => {
      let phase = Math.PI / 2;
      let walked = 0;
      let farthest = 0;
      const footAt = () => walked + LEG * Math.sin(gaitAt(phase, pace).legs[0].forward);
      const planted = footAt();
      while (phase < (Math.PI * 3) / 2) {
        farthest = Math.max(farthest, Math.abs(footAt() - planted));
        phase += strideOver(STEP, pace);
        walked += STEP;
      }
      assert.ok(farthest < 0.13, `the foot slid ${farthest.toFixed(2)}`);
      assert.ok(Math.abs(footAt() - planted) < 0.02);
    });
  }

  it("bends the knee only of the foot in the air, on its way forward", () => {
    for (let phase = 0; phase < Math.PI * 2; phase += 0.1) {
      const [left, right] = gaitAt(phase, 1).legs;
      const isLeftComing = gaitAt(phase + 0.01, 1).legs[0].forward > left.forward;
      assert.ok(isLeftComing ? right.knee < 0.02 : left.knee < 0.02);
    }
  });

  it("turns the short way round and never more than asked at once", () => {
    assert.ok(Math.abs(turnedTowards(3, -3, 0.1) - 3.1) < 1e-9);
    assert.equal(turnedTowards(0, 0.05, 0.1), 0.05);
  });
});
