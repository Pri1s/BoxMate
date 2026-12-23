import assert from "node:assert/strict";
import { test } from "node:test";
import { createMoveCapture } from "./moveCapture.js";

// Feeds [time, direction] pairs into a turn that is open from 1000 to 1900.
function play(frames) {
  const capture = createMoveCapture({ opensAt: 1000, closesAt: 1900 });
  for (const [now, direction] of frames) {
    const move = capture.update(direction, now);
    if (move !== undefined) return { move, now };
  }
  return undefined;
}

test("takes a direction once it has been held", () => {
  assert.deepEqual(play([[900, null], [1200, "left"], [1260, "left"], [1330, "left"]]), {
    move: "left",
    now: 1330,
  });
});

test("ignores directions passed through on the way", () => {
  const frames = [[900, null], [1200, "up"], [1250, "up"], [1300, "left"], [1430, "left"]];
  assert.equal(play(frames).move, "left");
});

test("a slightly early move counts when the turn opens, not before", () => {
  const frames = [[500, null], [800, "up"], [950, "up"], [1010, "up"]];
  assert.deepEqual(play(frames), { move: "up", now: 1010 });
});

test("a pose left over from the last turn doesn't count until the player resets", () => {
  assert.equal(play([[100, "left"], [1000, "left"], [1500, "left"], [1900, "left"]]).move, null);
  assert.equal(play([[100, "left"], [1000, null], [1200, "left"], [1330, "left"]]).move, "left");
});

test("losing track of the player mid-move doesn't cancel it", () => {
  assert.equal(play([[900, null], [1300, "down"], [1350, undefined], [1430, undefined]]).move, "down");
});

test("closing the turn takes a move in progress, or reports none", () => {
  assert.equal(play([[900, null], [1850, "right"], [1900, undefined]]).move, "right");
  assert.equal(play([[900, null], [1900, undefined]]).move, null);
  assert.equal(play([[1900, undefined]]).move, null);
});
