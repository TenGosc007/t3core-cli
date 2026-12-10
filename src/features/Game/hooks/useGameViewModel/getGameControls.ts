import type { GameSnapshot } from "../../engine/gameEngine";

export type GameControls = {
  /** Won, drawn or failed: play continues only after a restart. */
  isGameOver: boolean;
  /** False in AI vs AI, where the user only watches. */
  canSelectFields: boolean;
  /** History is enabled and can be offered now. */
  canShowHistory: boolean;
};

/**
 * What the user can do in the current game. AI vs AI history opens only
 * once the game has ended.
 */
export const getGameControls = (
  game: Pick<GameSnapshot, "mode" | "phase">,
  showHistory: boolean,
): GameControls => {
  const isGameOver = game.phase === "finished" || game.phase === "error";
  const canSelectFields = game.mode !== "aivsai";
  return {
    isGameOver,
    canSelectFields,
    canShowHistory: showHistory && (canSelectFields || isGameOver),
  };
};
