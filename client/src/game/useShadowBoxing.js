import { useCallback, useEffect, useRef, useState } from "react";
import { beep } from "./beep";
import { averagePose, headDirection } from "./directions";
import { createMoveCapture } from "./moveCapture";
import { loadTracker, watchCamera } from "./tracker";

export const BEATS = 3;

const RESTING_POSE_FRAMES = 10;
// How quickly the resting pose follows a player who shifts in their seat.
const RESTING_POSE_DRIFT = 0.01;

/**
 * Runs one player's side of the game. The server decides turns, hits and the winner;
 * this reads the player's own move from their camera and reports it.
 *
 * Phases: setup -> waiting -> (countdown -> go -> sent -> result) per turn -> over
 */
export function useShadowBoxing({ videoRef, send }) {
  const [game, setGame] = useState({ phase: "setup", combo: 0 });
  const [trackerStatus, setTrackerStatus] = useState("loading");
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [seen, setSeen] = useState({ face: false, head: null, point: null });
  // Players must show one point before they can start. It proves their camera can see their
  // hand, and gets the hand model's slow first run out of the way before a turn needs it.
  const [hasPointed, setHasPointed] = useState(false);

  const phase = useRef("setup");
  const turn = useRef(null);
  const timers = useRef([]);
  const resting = useRef(null);
  const recentPoses = useRef([]);

  const update = useCallback((changes) => {
    if (changes.phase) phase.current = changes.phase;
    setGame((current) => ({ ...current, ...changes }));
  }, []);

  const clearTimers = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  }, []);

  const sendMove = useCallback(
    (direction) => {
      const { id } = turn.current;
      turn.current = null;
      send({ type: "move", turn: id, direction });
      update({ phase: "sent", myMove: direction });
    },
    [send, update]
  );

  const onFrame = useCallback(
    ({ pose, point, now }) => {
      let head = null;
      if (pose) {
        recentPoses.current = [...recentPoses.current, pose].slice(-RESTING_POSE_FRAMES);
        if (resting.current) {
          head = headDirection(pose, resting.current);
          if (!head) {
            const drift = (key) =>
              resting.current[key] + (pose[key] - resting.current[key]) * RESTING_POSE_DRIFT;
            resting.current = { yaw: drift("yaw"), pitch: drift("pitch") };
          }
        }
      }

      const face = Boolean(pose);
      setSeen((last) =>
        last.face === face && last.head === head && last.point === point
          ? last
          : { face, head, point }
      );
      if (point) setHasPointed(true);

      if (!turn.current) return;
      const isAttacker = turn.current.role === "attacker";
      const direction = isAttacker ? point : face ? head : undefined;
      const move = turn.current.capture.update(direction, now);
      if (move !== undefined) sendMove(move);
    },
    [sendMove]
  );

  // Both are watched before the game so players can try them out. During a turn only the
  // one that matters is, which keeps frames coming quickly.
  const wants = useCallback(() => {
    if (turn.current) {
      const isAttacker = turn.current.role === "attacker";
      return { head: !isAttacker, hand: isAttacker };
    }
    const beforeGame = ["setup", "waiting", "over"].includes(phase.current);
    return { head: beforeGame, hand: beforeGame };
  }, []);

  useEffect(() => {
    let stopWatching;
    let cancelled = false;

    loadTracker().then(
      (tracker) => {
        if (cancelled) return;
        setTrackerStatus("ready");
        stopWatching = watchCamera(videoRef.current, tracker, wants, onFrame);
      },
      (error) => {
        console.error("Could not load camera tracking", error);
        if (!cancelled) setTrackerStatus("error");
      }
    );

    return () => {
      cancelled = true;
      stopWatching?.();
      clearTimers();
    };
  }, [videoRef, wants, onFrame, clearTimers, loadAttempt]);

  function retry() {
    setTrackerStatus("loading");
    setLoadAttempt((attempt) => attempt + 1);
  }

  function startTurn({ turn: id, role, combo, countdownMs, windowMs }) {
    clearTimers();
    const opensAt = performance.now() + countdownMs;
    const closesAt = opensAt + windowMs;
    const capture = createMoveCapture({ opensAt, closesAt });
    turn.current = { id, role, capture };

    const later = (ms, action) => timers.current.push(setTimeout(action, ms));
    const beat = (number) => {
      beep(440);
      update({ beat: number });
    };

    update({ phase: "countdown", role, combo, myMove: null, result: null, opponentReady: false });
    beat(1);
    for (let number = 2; number <= BEATS; number++) {
      later((countdownMs / BEATS) * (number - 1), () => beat(number));
    }
    later(countdownMs, () => {
      beep(880, 0.2);
      if (turn.current) update({ phase: "go" });
    });
    later(countdownMs + windowMs, () => {
      if (turn.current) sendMove(capture.update(undefined, closesAt));
    });
  }

  function showResult(result) {
    clearTimers();
    turn.current = null;
    update({ phase: result.winner ? "over" : "result", combo: result.combo, result });
  }

  function handleMessage(msg) {
    if (msg.type === "opponent-ready") update({ opponentReady: true });
    if (msg.type === "turn") startTurn(msg);
    if (msg.type === "result") showResult(msg);
  }

  /** Tells the server this player is ready, taking how they sit now as facing forward. */
  function ready() {
    resting.current = averagePose(recentPoses.current);
    update({ phase: "waiting" });
    send({ type: "ready" });
  }

  return { game, trackerStatus, seen, hasPointed, ready, retry, handleMessage };
}
