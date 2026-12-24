import assert from "node:assert/strict";
import { test } from "node:test";
import { averagePose, headDirection, headPose, pointDirection } from "./directions.js";

const ASPECT = 4 / 3;

// A face looking `yaw` degrees to the player's right and `pitch` degrees up, as the
// camera sees it: the player's right is image left, and y grows downwards.
function face(yaw, pitch) {
  const [y, p] = [yaw, pitch].map((d) => (d * Math.PI) / 180);
  const nose = { x: -Math.sin(y) * Math.cos(p), y: -Math.sin(p), z: -Math.cos(y) * Math.cos(p) };
  const place = (v) => ({ x: 0.5 + (0.1 * v.x) / ASPECT, y: 0.5 + 0.1 * v.y, z: (0.1 * v.z) / ASPECT });
  const landmarks = [];
  landmarks[1] = place(nose);
  landmarks[234] = place({ x: -Math.cos(y), y: 0, z: Math.sin(y) });
  landmarks[454] = place({ x: Math.cos(y), y: 0, z: -Math.sin(y) });
  return landmarks;
}

// A hand whose index finger points along (x, y, z) in the camera image.
function hand({ x, y, z = 0 }, { indexCurled = false, othersCurled = true } = {}) {
  const at = (d) => ({ x: x * d, y: y * d, z: z * d });
  const points = Array.from({ length: 21 }, () => at(0));
  const finger = (knuckle, curled) => {
    points[knuckle] = at(0.08);
    points[knuckle + 1] = at(0.11);
    points[knuckle + 3] = at(curled ? 0.07 : 0.16);
  };
  finger(5, indexCurled);
  [9, 13, 17].forEach((knuckle) => finger(knuckle, othersCurled));
  return points;
}

test("head angles come out in the player's own left and right", () => {
  for (const [yaw, pitch] of [[0, 0], [30, 0], [-30, 0], [0, 25], [0, -25], [40, 10]]) {
    const pose = headPose(face(yaw, pitch), ASPECT);
    assert.ok(Math.abs(pose.yaw - yaw) < 0.01, `yaw ${pose.yaw} should be ${yaw}`);
    assert.ok(Math.abs(pose.pitch - pitch) < 0.01, `pitch ${pose.pitch} should be ${pitch}`);
  }
});

test("head direction is measured from the resting pose", () => {
  const resting = averagePose([{ yaw: 4, pitch: -11 }, { yaw: 6, pitch: -9 }]);
  assert.deepEqual(resting, { yaw: 5, pitch: -10 });

  const look = (yaw, pitch) => headDirection({ yaw: 5 + yaw, pitch: -10 + pitch }, resting);
  assert.equal(look(0, 0), null);
  assert.equal(look(12, -8), null);
  assert.equal(look(30, 5), "right");
  assert.equal(look(-30, 5), "left");
  assert.equal(look(5, 20), "up");
  assert.equal(look(5, -20), "down");
});

test("pointing uses the player's own left and right", () => {
  assert.equal(pointDirection(hand({ x: -1, y: 0 })), "right");
  assert.equal(pointDirection(hand({ x: 1, y: 0 })), "left");
  assert.equal(pointDirection(hand({ x: 0, y: -1 })), "up");
  assert.equal(pointDirection(hand({ x: 0, y: 1 })), "down");
});

test("unclear hands are not a point", () => {
  const left = { x: 1, y: 0 };
  assert.equal(pointDirection(hand(left, { indexCurled: true })), null, "fist");
  assert.equal(pointDirection(hand(left, { othersCurled: false })), null, "open hand");
  assert.equal(pointDirection(hand({ x: 0.7, y: 0.7 })), null, "diagonal");
  assert.equal(pointDirection(hand({ x: 0.2, y: 0, z: -1 })), null, "at the camera");
});
