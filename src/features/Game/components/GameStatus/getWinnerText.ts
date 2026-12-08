import type { PlayerSymbol } from "../../engine/gameEngine";

import { getPlayerLabel } from "../PlayerPrompt/getPlayerLabel";

/**
 * Parts of the win message: "Player O wins!" in PvP, and "You (O) win!" or
 * "AI (X) wins!" against the AI.
 */
export const getWinnerText = (
  winner: PlayerSymbol,
  humanSymbol: PlayerSymbol | null,
) => {
  const label = getPlayerLabel(winner, humanSymbol);
  return {
    label,
    symbol: humanSymbol === null ? winner : `(${winner})`,
    verb: label === "You" ? "win" : "wins",
  };
};
