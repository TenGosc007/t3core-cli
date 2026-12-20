import type { GameSnapshot } from "../../engine/gameEngine";

import { Text } from "ink";

import { useFrameFitsTerminal } from "@/components/Layout";
import { formatDuration } from "@/utils/formatDuration";

import { useTurnClock } from "../../hooks/useTurnClock";
import { getTurnClock } from "./getTurnClock";

type CurrentTurnClockProps = {
  game: Pick<GameSnapshot, "timed" | "phase" | "movesCount">;
  isAIThinkingShown: boolean;
  /** `GameEngine.getTurnElapsedMs`. */
  readElapsedMs: () => number | null;
};

/**
 * The time of the turn the prompt names, such as `0:12`, in a timed game;
 * nothing otherwise, and nothing while the frame is taller than the
 * terminal. Only this component redraws each second, not the board.
 */
export const CurrentTurnClock = ({
  game,
  isAIThinkingShown,
  readElapsedMs,
}: CurrentTurnClockProps) => {
  const fitsTerminal = useFrameFitsTerminal();
  const clock = getTurnClock(game, isAIThinkingShown);
  const { seconds, fits } = useTurnClock({
    turn: clock?.turn ?? -1,
    ticking: clock?.ticking ?? false,
    readElapsedMs,
    fitsTerminal,
  });
  if (clock === null || !fits) return null;
  return <Text dimColor>{formatDuration(seconds * 1000)}</Text>;
};
