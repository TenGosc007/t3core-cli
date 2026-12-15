import type { PlayerSymbol } from "../../engine/gameEngine";
import type { PlayerRoles } from "../PlayerPrompt/getPlayerLabel";

import { GAME_MODE } from "../../engine/gameEngine";
import { getPlayerLabel } from "../PlayerPrompt/getPlayerLabel";

/**
 * Parts of the result message: "Player O wins! 🎉" in PvP, "You (O) win! 🎉"
 * or "You (O) lose 😞" against the AI, and "AI (O) wins! 🎉" in AI vs AI.
 * `player` is the symbol shown, coloured as on the board: the winner, or the
 * user's own symbol after a loss to the AI.
 */
export const getWinnerText = (winner: PlayerSymbol, roles: PlayerRoles) => {
  const { mode, humanSymbol } = roles;

  if (mode === GAME_MODE.ai && humanSymbol !== null && winner !== humanSymbol) {
    return {
      label: "You",
      player: humanSymbol,
      symbol: `(${humanSymbol})`,
      verb: "lose",
      ending: " 😞",
    };
  }

  const label = getPlayerLabel(winner, roles);
  return {
    label,
    player: winner,
    symbol: mode === GAME_MODE.pvp ? winner : `(${winner})`,
    verb: label === "You" ? "win" : "wins",
    ending: "! 🎉",
  };
};
