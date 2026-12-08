import type { PlayerSymbol } from "../../engine/gameEngine";

/** "Player" in PvP; "You" or "AI" when playing against the AI. */
export const getPlayerLabel = (
  player: PlayerSymbol,
  humanSymbol: PlayerSymbol | null,
): string => {
  if (humanSymbol === null) return "Player";
  return player === humanSymbol ? "You" : "AI";
};
