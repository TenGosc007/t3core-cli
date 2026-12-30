import type { GameSnapshot, PlayerSymbol } from "../../engine/gameEngine";
import type { LocalPlayer } from "../../utils/localSymbol";

import { getLocalSymbol } from "../../utils/localSymbol";

/** Who controls each symbol: the mode and the symbol played here, if any. */
export type PlayerRoles = Pick<GameSnapshot, "mode"> & LocalPlayer;

/**
 * "Player" in PvP, "AI" in AI vs AI, "You" or "AI" against the AI, and "You"
 * or "Opponent" online.
 */
export const getPlayerLabel = (
  player: PlayerSymbol,
  roles: PlayerRoles,
): string => {
  if (roles.mode === "aivsai") return "AI";
  const localSymbol = getLocalSymbol(roles);
  if (localSymbol === null) return "Player";
  if (player === localSymbol) return "You";
  return roles.online ? "Opponent" : "AI";
};
