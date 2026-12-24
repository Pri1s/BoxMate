// Turns MediaPipe landmarks into "up", "down", "left" or "right" from the player's own
// point of view. The camera image is not mirrored, so the player's right is image left.

const NOSE_TIP = 1;
const FACE_EDGES = [234, 454];

const WRIST = 0;
const INDEX = { knuckle: 5, middle: 6, tip: 8 };
const OTHER_FINGERS = [
  { middle: 10, tip: 12 },
  { middle: 14, tip: 16 },
  { middle: 18, tip: 20 },
];

// How far the head has to turn from its resting position, in degrees. Kept low because a
// look that isn't noticed counts as a hit. Not yet tuned on real players.
const YAW_THRESHOLD = 16;
const PITCH_THRESHOLD = 10;

// How clearly a finger has to favour one axis over the other.
const AXIS_RATIO = 1.3;

// Fingertip distance from the wrist, relative to the finger's middle joint. Measured on
// hand emoji: about 1.2 to 1.5 for a pointing finger, 0.6 to 1.2 for the curled ones
// beside it, and 1.35 or more for an open hand.
const EXTENDED_REACH = 1.15;
const CURLED_REACH = 1.25;

const DEGREES = 180 / Math.PI;

const subtract = (a, b) => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
const length = (v) => Math.hypot(v.x, v.y, v.z);
const distance = (a, b) => length(subtract(a, b));

/** Head angles in degrees. Positive yaw is the player's right, positive pitch is up. */
export function headPose(landmarks, aspectRatio) {
  const toSquare = (p) => ({ x: p.x * aspectRatio, y: p.y, z: p.z * aspectRatio });
  const [a, b] = FACE_EDGES.map((i) => toSquare(landmarks[i]));
  const centre = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2 };
  const forward = subtract(toSquare(landmarks[NOSE_TIP]), centre);

  return {
    yaw: Math.atan2(-forward.x, -forward.z) * DEGREES,
    pitch: Math.atan2(-forward.y, Math.hypot(forward.x, forward.z)) * DEGREES,
  };
}

export function averagePose(poses) {
  const mean = (key) => poses.reduce((sum, pose) => sum + pose[key], 0) / poses.length;
  return { yaw: mean("yaw"), pitch: mean("pitch") };
}

/** Direction the head is turned relative to `resting`, or null when facing forward. */
export function headDirection(pose, resting) {
  const yaw = (pose.yaw - resting.yaw) / YAW_THRESHOLD;
  const pitch = (pose.pitch - resting.pitch) / PITCH_THRESHOLD;

  if (Math.max(Math.abs(yaw), Math.abs(pitch)) < 1) return null;
  if (Math.abs(yaw) > Math.abs(pitch)) return yaw > 0 ? "right" : "left";
  return pitch > 0 ? "up" : "down";
}

/** Direction the index finger points, or null when the hand isn't clearly pointing. */
export function pointDirection(hand) {
  const reach = ({ middle, tip }) =>
    distance(hand[tip], hand[WRIST]) / distance(hand[middle], hand[WRIST]);

  const curled = OTHER_FINGERS.filter((finger) => reach(finger) < CURLED_REACH).length;
  if (reach(INDEX) < EXTENDED_REACH || curled < 2) return null;

  const finger = subtract(hand[INDEX.tip], hand[INDEX.knuckle]);
  const across = Math.abs(finger.x);
  const along = Math.abs(finger.y);

  const pointingAtCamera = Math.hypot(across, along) < 0.5 * length(finger);
  if (pointingAtCamera) return null;

  if (across > along * AXIS_RATIO) return finger.x < 0 ? "right" : "left";
  if (along > across * AXIS_RATIO) return finger.y < 0 ? "up" : "down";
  return null;
}
