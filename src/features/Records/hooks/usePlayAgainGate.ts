import { useCallback, useRef } from "react";

import { useShowAfterDelay } from "@/hooks/useShowAfterDelay";

import { PLAY_AGAIN_LOCK_MS } from "../constants/recordsConstants";
import { now } from "../utils/clock";
import { isPlayAgainPress } from "../utils/playAgainGate";

/**
 * Lets Enter start a new ranked game only `PLAY_AGAIN_LOCK_MS` after `key`
 * appears, and only as a fresh press; see `isPlayAgainPress`. Call `confirm`
 * for every Enter or space press after the game.
 */
export const usePlayAgainGate = (key: object | null, onPlayAgain: () => void) => {
  const isUnlocked = useShowAfterDelay(key, PLAY_AGAIN_LOCK_MS);
  const lastPressAt = useRef<number | null>(null);

  const confirm = useCallback(() => {
    const time = now();
    const isPlay = isPlayAgainPress({
      isUnlocked,
      lastPressAt: lastPressAt.current,
      now: time,
    });
    lastPressAt.current = time;
    if (isPlay) onPlayAgain();
  }, [isUnlocked, onPlayAgain]);

  return { isUnlocked, confirm };
};
