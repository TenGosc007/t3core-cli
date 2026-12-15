import type { AfterGameView } from "../../reducers/gameReducer";

import { useInput } from "ink";

import { getNextAfterGameView } from "./getNextAfterGameView";

type Props = {
  /** True once a ranked game's summary is shown and no prompt is open. */
  isActive: boolean;
  view: AfterGameView;
  setView: (view: AfterGameView) => void;
};

/**
 * `←` and `→`, or `1`, `2` and `3`, switch between the board, the summary
 * and the records after a ranked game, with arrow navigation and with typed
 * input alike. There is no text input after a game, so the numbers are
 * single keys.
 */
export const useAfterGameViewInput = ({ isActive, view, setView }: Props) => {
  useInput(
    (input, key) => {
      const next = getNextAfterGameView(view, input, key);
      if (next !== null) setView(next);
    },
    { isActive },
  );
};
