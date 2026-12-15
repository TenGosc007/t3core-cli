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
 * `←` and `→` switch between the board, the summary and the records after a
 * ranked game, with arrow navigation and with typed input alike.
 */
export const useAfterGameViewInput = ({ isActive, view, setView }: Props) => {
  useInput(
    (_, key) => {
      const next = getNextAfterGameView(view, key);
      if (next !== null) setView(next);
    },
    { isActive },
  );
};
