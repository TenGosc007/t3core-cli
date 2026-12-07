import { GAME_PHASE, type GamePhase } from "../../engine/gameEngine";

type HistoryToggleState = {
  showHistory: boolean;
  isHistoryModeOn: boolean;
  phase: GamePhase;
  historyLength: number;
};

export type HistoryToggle = { type: "toggle" } | { type: "error"; error: string };

export const getHistoryToggle = ({
  showHistory,
  isHistoryModeOn,
  phase,
  historyLength,
}: HistoryToggleState): HistoryToggle => {
  if (!showHistory) return { type: "error", error: "History is disabled" };
  if (!isHistoryModeOn && phase === GAME_PHASE.aiThinking) {
    return { type: "error", error: "Wait for the AI move" };
  }
  if (historyLength > 1) return { type: "toggle" };
  return { type: "error", error: "No moves to view" };
};
