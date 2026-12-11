import type { GameSnapshot, PlayerSymbol } from "../../engine/gameEngine";

/**
 * Player to name above the board, or null once the game is won or drawn and
 * nobody can move. A quick AI reply keeps the user's prompt, so the AI's name
 * does not flash for a moment; the AI is named only once its thinking
 * indicator is shown.
 */
export const getPromptedPlayer = (
  game: Pick<GameSnapshot, "phase" | "currentPlayer" | "humanSymbol">,
  isAIThinkingShown: boolean,
): PlayerSymbol | null => {
  if (game.phase === "finished") return null;
  if (
    game.phase === "ai-thinking" &&
    !isAIThinkingShown &&
    game.humanSymbol !== null
  ) {
    return game.humanSymbol;
  }
  return game.currentPlayer;
};
