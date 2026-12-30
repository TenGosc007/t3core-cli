import type { GameSnapshot } from "../../engine/gameEngine";

export type GameControls = {
  /** Won, drawn or failed: play continues only after a restart. */
  isGameOver: boolean;
  /** False in AI vs AI, where the user only watches. */
  canSelectFields: boolean;
  /** History is enabled and can be offered now; never in Ranked or online. */
  canShowHistory: boolean;
  /**
   * A ranked or online game is running: it cannot pause, so leaving gives it
   * up. An online game whose room has closed can only be left.
   */
  canForfeit: boolean;
};

/**
 * What the user can do in the current game. AI vs AI history opens only
 * once the game has ended; ranked and online games have no history.
 */
export const getGameControls = (
  game: Pick<GameSnapshot, "mode" | "phase" | "ranked"> &
    Partial<Pick<GameSnapshot, "online">>,
  showHistory: boolean,
): GameControls => {
  const isGameOver = game.phase === "finished" || game.phase === "error";
  const canSelectFields = game.mode !== "aivsai";
  const isRanked = game.ranked !== null;
  const online = game.online ?? null;
  return {
    isGameOver,
    canSelectFields,
    canShowHistory:
      showHistory && !isRanked && online === null && (canSelectFields || isGameOver),
    canForfeit: (isRanked || (online?.isOpen ?? false)) && !isGameOver,
  };
};
