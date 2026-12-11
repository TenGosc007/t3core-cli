import type { PlayerSymbol } from "../../engine/gameEngine";
import type { PlayerRoles } from "../PlayerPrompt/getPlayerLabel";

import { getPlayerLabel } from "../PlayerPrompt/getPlayerLabel";

/**
 * Parts of the win message: "Player O wins!" in PvP, "You (O) win!" or
 * "AI (X) wins!" against the AI, and "AI (O) wins!" in AI vs AI.
 */
export const getWinnerText = (winner: PlayerSymbol, roles: PlayerRoles) => {
  const label = getPlayerLabel(winner, roles);
  return {
    label,
    symbol: roles.mode === "pvp" ? winner : `(${winner})`,
    verb: label === "You" ? "win" : "wins",
  };
};
