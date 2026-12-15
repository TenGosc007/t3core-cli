import { useInput } from "ink";
import { useCallback, useState } from "react";

import { useRankingsStore } from "@/services/rankings";
import { beep } from "@/services/settings";

import { handleClearRecordsInput } from "./handleClearRecordsInput";

/**
 * The "Clear all records? Y/N" question of the Settings screen. While it is
 * open, it alone reads the keyboard: the screen must turn off its other
 * handlers and show the question instead of the typed input.
 */
export const useClearRecordsConfirm = () => {
  const [isConfirming, setIsConfirming] = useState(false);
  /** Shown after the records were cleared, until the next choice. */
  const [isCleared, setIsCleared] = useState(false);
  const clear = useRankingsStore((state) => state.clear);

  const ask = useCallback(() => {
    beep();
    setIsCleared(false);
    setIsConfirming(true);
  }, []);

  useInput(
    (input, key) => {
      const answer = handleClearRecordsInput(input, key);
      if (answer === "noop") return;
      beep();
      if (answer === "clear") clear();
      setIsCleared(answer === "clear");
      setIsConfirming(false);
    },
    { isActive: isConfirming },
  );

  return {
    isConfirming,
    isCleared,
    ask,
    /** Hides the "Records cleared" notice. */
    dismiss: useCallback(() => setIsCleared(false), []),
  };
};
