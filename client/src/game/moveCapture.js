// A direction has to be held this long, so passing through "up" on the way to "left"
// doesn't count as "up".
const HOLD_MS = 120;

/**
 * Picks one move out of the stream of directions seen during a turn.
 *
 * `update` takes a direction, null for a neutral pose, or undefined when tracking was lost.
 * It returns undefined while undecided, then the move, or null if there was no clear move.
 */
export function createMoveCapture({ opensAt, closesAt }) {
  // Set once the player is neutral, so a pose left over from the last turn doesn't count.
  let hasReset = false;
  let candidate = null;
  let since = 0;

  return {
    update(direction, now) {
      if (direction === null) {
        hasReset = true;
        candidate = null;
      } else if (direction && hasReset && direction !== candidate) {
        candidate = direction;
        since = now;
      }

      if (now >= closesAt) return candidate;
      if (now >= opensAt && candidate && now - since >= HOLD_MS) return candidate;
      return undefined;
    },
  };
}
