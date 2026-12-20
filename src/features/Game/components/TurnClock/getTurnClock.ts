import type { GameSnapshot } from "../../engine/gameEngine";

/**
 * The turn the clock above the board times, which keys the clock so that
 * each turn starts from 0:00, and whether its time still runs.
 */
export type TurnClockState = {
  readonly turn: number;
  readonly ticking: boolean;
};

/**
 * The clock for the prompted player's turn, or null to hide it: when the
 * game is not timed, and in every phase but `human-turn` and `ai-thinking`.
 * A quick AI reply keeps the user's prompt (see `getPromptedPlayer`), so
 * until the thinking indicator shows, the clock keeps the user's last time
 * instead of starting the AI's turn.
 */
export const getTurnClock = (
  game: Pick<GameSnapshot, "timed" | "phase" | "movesCount">,
  isAIThinkingShown: boolean,
): TurnClockState | null => {
  if (!game.timed) return null;
  if (game.phase === "human-turn") {
    return { turn: game.movesCount, ticking: true };
  }
  if (game.phase !== "ai-thinking") return null;
  return isAIThinkingShown
    ? { turn: game.movesCount, ticking: true }
    : { turn: game.movesCount - 1, ticking: false };
};
