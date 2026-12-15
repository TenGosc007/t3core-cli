import type { AfterGameView } from "../../reducers/gameReducer";
import type { Key } from "ink";

import { AFTER_GAME_VIEWS } from "../../reducers/gameReducer";

/**
 * The view `←` or `→` switches to, or null when the key does not switch:
 * another key, or an arrow pointing past the first or the last view.
 */
export const getNextAfterGameView = (
  view: AfterGameView,
  key: Pick<Key, "leftArrow" | "rightArrow">,
): AfterGameView | null => {
  const step = key.leftArrow ? -1 : key.rightArrow ? 1 : 0;
  if (step === 0) return null;
  return AFTER_GAME_VIEWS[AFTER_GAME_VIEWS.indexOf(view) + step] ?? null;
};
