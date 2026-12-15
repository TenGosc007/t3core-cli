import type { GameSnapshot } from "../../engine/gameEngine";

export type GameControls = {
  /** Won, drawn or failed: play continues only after a restart. */
  isGameOver: boolean;
  /** False in AI vs AI, where the user only watches. */
  canSelectFields: boolean;
  /** History is enabled and can be offered now; never in Ranked. */
  canShowHistory: boolean;
  /** A ranked game is running: it cannot pause, so leaving gives it up. */
  canForfeit: boolean;
};

/**
 * What the user can do in the current game. AI vs AI history opens only
 * once the game has ended; a ranked game has no history.
 */
export const getGameControls = (
  game: Pick<GameSnapshot, "mode" | "phase" | "ranked">,
  showHistory: boolean,
): GameControls => {
  const isGameOver = game.phase === "finished" || game.phase === "error";
  const canSelectFields = game.mode !== "aivsai";
  const isRanked = game.ranked !== null;
  return {
    isGameOver,
    canSelectFields,
    canShowHistory:
      showHistory && !isRanked && (canSelectFields || isGameOver),
    canForfeit: isRanked && !isGameOver,
  };
};
