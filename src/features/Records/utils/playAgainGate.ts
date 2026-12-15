import { PLAY_AGAIN_QUIET_MS } from "../constants/recordsConstants";

type PlayAgainPress = {
  /** The lock after the summary, or after the name prompt, has ended. */
  isUnlocked: boolean;
  /** When Enter or space was last pressed on this screen, or null. */
  lastPressAt: number | null;
  now: number;
};

/**
 * Whether an Enter or space press starts a new ranked game: only once the
 * lock has ended, and only as a fresh press after a quiet moment. Every
 * press restarts the quiet period, so spamming or holding Enter never
 * starts a game.
 */
export const isPlayAgainPress = ({
  isUnlocked,
  lastPressAt,
  now,
}: PlayAgainPress): boolean =>
  isUnlocked && (lastPressAt === null || now - lastPressAt >= PLAY_AGAIN_QUIET_MS);
