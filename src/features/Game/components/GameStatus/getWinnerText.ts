import type { GameStatus, PlayerSymbol } from "../../engine/gameEngine";
import type { PlayerRoles } from "../PlayerPrompt/getPlayerLabel";

import { GAME_MODE } from "../../engine/gameEngine";
import { getLocalSymbol } from "../../utils/localSymbol";
import { getPlayerLabel } from "../PlayerPrompt/getPlayerLabel";

type WinReason = Extract<GameStatus, { status: "win" }>["reason"];

/** Why an online game ended without a line, for the winner and the loser. */
const FORFEIT_TEXTS: Partial<Record<WinReason, { won: string; lost: string }>> = {
  resignation: { won: ": the opponent gave up", lost: ": you gave up" },
  abandonment: { won: ": the opponent was away", lost: ": you were away" },
};

/**
 * Parts of the result message: "Player O wins! 🎉" in PvP, "You (O) win! 🎉"
 * or "You (O) lose 😞" against the AI and online, and "AI (O) wins! 🎉" in AI
 * vs AI. `player` is the symbol shown, coloured as on the board: the winner,
 * or the user's own symbol after a loss.
 */
export const getWinnerText = (
  winner: PlayerSymbol,
  roles: PlayerRoles,
  reason: WinReason = "line",
) => {
  const localSymbol = getLocalSymbol(roles);
  const forfeit = FORFEIT_TEXTS[reason];

  if (localSymbol !== null && winner !== localSymbol) {
    return {
      label: "You",
      player: localSymbol,
      symbol: `(${localSymbol})`,
      verb: "lose",
      ending: `${forfeit?.lost ?? ""} 😞`,
    };
  }

  const label = getPlayerLabel(winner, roles);
  const isLocalPvP = roles.mode === GAME_MODE.pvp && localSymbol === null;
  return {
    label,
    player: winner,
    symbol: isLocalPvP ? winner : `(${winner})`,
    verb: label === "You" ? "win" : "wins",
    ending: `${forfeit?.won ?? "!"} 🎉`,
  };
};
