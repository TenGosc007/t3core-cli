import type { GamePhase } from "../../engine/gameEngine";

type HistoryToggleState = {
  showHistory: boolean;
  isHistoryModeOn: boolean;
  phase: GamePhase;
  historyLength: number;
  /** AI vs AI: the game plays itself, so history waits for its end. */
  isAutoPlay: boolean;
  /** A ranked game has no history: it cannot go back. */
  isRanked: boolean;
  /** Nor has an online game, because one player alone cannot go back. */
  isOnline?: boolean;
};

export type HistoryToggle = { type: "toggle" } | { type: "error"; error: string };

export const getHistoryToggle = ({
  showHistory,
  isHistoryModeOn,
  phase,
  historyLength,
  isAutoPlay,
  isRanked,
  isOnline = false,
}: HistoryToggleState): HistoryToggle => {
  if (isRanked) {
    return { type: "error", error: "History is not available in Ranked" };
  }
  if (isOnline) {
    return { type: "error", error: "History is not available online" };
  }
  if (!showHistory) return { type: "error", error: "History is disabled" };
  const isOver = phase === "finished" || phase === "error";
  if (!isHistoryModeOn && isAutoPlay && !isOver) {
    return { type: "error", error: "Wait for the game to end" };
  }
  if (!isHistoryModeOn && phase === "ai-thinking") {
    return { type: "error", error: "Wait for the AI move" };
  }
  if (historyLength > 1) return { type: "toggle" };
  return { type: "error", error: "No moves to view" };
};
