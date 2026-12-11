import type { GameSnapshot, PlayerSymbol } from "../../engine/gameEngine";

/** Who controls each symbol: the mode and the user's symbol, if any. */
export type PlayerRoles = Pick<GameSnapshot, "mode" | "humanSymbol">;

/** "Player" in PvP, "AI" in AI vs AI, and "You" or "AI" against the AI. */
export const getPlayerLabel = (
  player: PlayerSymbol,
  { mode, humanSymbol }: PlayerRoles,
): string => {
  if (mode === "aivsai") return "AI";
  if (humanSymbol === null) return "Player";
  return player === humanSymbol ? "You" : "AI";
};
