import type { AfterGameView } from "../../reducers/gameReducer";
import type { Key } from "ink";

import { AFTER_GAME_VIEWS } from "../../reducers/gameReducer";

/** The view a number chooses: `1` the board, `2` the summary, `3` the records. */
const getNumberedView = (input: string): AfterGameView | null =>
  AFTER_GAME_VIEWS[Number(input) - 1] ?? null;

/**
 * The view a key switches to, or null when it does not switch:
 * - `←` and `→` move one view, and stop at the first and the last;
 * - `1`, `2` and `3` choose a view directly, for terminals without arrow
 *   keys; the view already shown gives null.
 */
export const getNextAfterGameView = (
  view: AfterGameView,
  input: string,
  key: Pick<Key, "leftArrow" | "rightArrow">,
): AfterGameView | null => {
  const step = key.leftArrow ? -1 : key.rightArrow ? 1 : 0;
  const next =
    step === 0
      ? getNumberedView(input)
      : (AFTER_GAME_VIEWS[AFTER_GAME_VIEWS.indexOf(view) + step] ?? null);
  return next === view ? null : next;
};
