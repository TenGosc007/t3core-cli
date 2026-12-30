import type { GameSnapshot, PlayerSymbol } from "../engine/gameEngine";

/** Who sits at this computer; `online` may be left out for local games. */
export type LocalPlayer = Pick<GameSnapshot, "humanSymbol"> &
  Partial<Pick<GameSnapshot, "online">>;

/**
 * The symbol of the only player at this computer, against the AI or online.
 * Null when both players, or none, are here.
 */
export const getLocalSymbol = ({
  humanSymbol,
  online,
}: LocalPlayer): PlayerSymbol | null =>
  humanSymbol ?? online?.localSymbol ?? null;
