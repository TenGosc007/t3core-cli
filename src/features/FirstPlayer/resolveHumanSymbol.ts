import type { FirstPlayer } from "./constants/firstPlayerOptions";
import type { PlayerSymbol } from "@/features/Game/engine/types";

import { PLAYER_SYMBOLS } from "@/features/Game/engine/types";

const [OPENING_SYMBOL, SECOND_SYMBOL] = PLAYER_SYMBOLS;

/**
 * The user's symbol for a "who starts" choice. Call it when the choice is
 * made, never while rendering, because "random" is not deterministic.
 * @param random - Returns a number in [0, 1), like `Math.random`.
 */
export const resolveHumanSymbol = (
  firstPlayer: FirstPlayer,
  random: () => number = Math.random,
): PlayerSymbol => {
  if (firstPlayer === "human") return OPENING_SYMBOL;
  if (firstPlayer === "opponent") return SECOND_SYMBOL;
  return random() < 0.5 ? OPENING_SYMBOL : SECOND_SYMBOL;
};
