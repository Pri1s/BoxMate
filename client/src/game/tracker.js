// Finds the player's face and hand in their own camera, entirely in the browser.
//
// @mediapipe/tasks-vision is pinned to 0.10.35 on purpose: from 1.0.0 it sends usage
// metrics to Google, and BoxMate players are meant to be anonymous.

import wasmLoaderPath from "@mediapipe/tasks-vision/vision_wasm_internal.js?url";
import wasmBinaryPath from "@mediapipe/tasks-vision/vision_wasm_internal.wasm?url";
import { headPose, pointDirection } from "./directions.js";

const MODELS = "https://storage.googleapis.com/mediapipe-models";
const FACE_MODEL = `${MODELS}/face_landmarker/face_landmarker/float16/1/face_landmarker.task`;
const HAND_MODEL = `${MODELS}/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task`;

let loading = null;

/** Downloads the models once and keeps them for later matches. */
export function loadTracker() {
  loading ??= createTracker().catch((error) => {
    loading = null;
    throw error;
  });
  return loading;
}

async function createTracker() {
  const { FaceLandmarker, HandLandmarker } = await import("@mediapipe/tasks-vision");
  const fileset = { wasmLoaderPath, wasmBinaryPath };

  async function create(Task, modelAssetPath) {
    const withDelegate = (delegate) =>
      Task.createFromOptions(fileset, {
        baseOptions: { modelAssetPath, delegate },
        runningMode: "VIDEO",
      });
    try {
      return await withDelegate("GPU");
    } catch {
      return withDelegate("CPU");
    }
  }

  const face = await create(FaceLandmarker, FACE_MODEL);
  const hand = await create(HandLandmarker, HAND_MODEL);
  return { face, hand };
}

/**
 * Calls `onFrame({ pose, point, now })` for each new camera frame until stopped.
 *
 * `wants()` says which of { head, hand } to look for, since each one costs time.
 * `pose` is null when no face is visible, `point` is null when no hand is pointing.
 */
export function watchCamera(video, tracker, wants, onFrame) {
  let request;
  let lastFrame = -1;

  function check() {
    request = requestAnimationFrame(check);
    if (video.readyState < 2 || video.currentTime === lastFrame) return;
    lastFrame = video.currentTime;

    const { head, hand } = wants();
    if (!head && !hand) return;

    const now = performance.now();
    const face = head && tracker.face.detectForVideo(video, now).faceLandmarks[0];
    const fingers = hand && tracker.hand.detectForVideo(video, now).worldLandmarks[0];
    onFrame({
      pose: face ? headPose(face, video.videoWidth / video.videoHeight) : null,
      point: fingers ? pointDirection(fingers) : null,
      now,
    });
  }

  check();
  return () => cancelAnimationFrame(request);
}
