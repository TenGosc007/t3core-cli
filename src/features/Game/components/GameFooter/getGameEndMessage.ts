import type { GamePhase } from "../../engine/gameEngine";

/**
 * The footer after a game: the keys that work there, in both input modes.
 * Null while the game still runs. `h` is listed only when history can open.
 */
export const getGameEndMessage = (
  phase: GamePhase,
  canShowHistory: boolean,
): string | null => {
  if (phase !== "finished" && phase !== "error") return null;
  const enter = phase === "finished" ? "Enter: play again" : "Enter: restart";
  const history = canShowHistory ? ["h: history"] : [];
  return [enter, ...history, "i: info", "q: back"].join(" · ");
};
