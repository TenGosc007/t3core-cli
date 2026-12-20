import type { GameEngine, GamePhase, VariantDescriptor } from "../../engine/gameEngine";
import type { TooNarrow } from "../../utils/terminalWidth";

import { useStdout } from "ink";
import { useCallback, useState } from "react";

import { useTerminalColumns } from "@/hooks/useTerminalColumns";
import { terminalColumns } from "@/utils/terminalSize";

import { getRequiredColumns } from "../../utils/terminalWidth";

type BoardSize = Pick<VariantDescriptor, "rows" | "columns">;

const DEFAULT_COLUMNS = 80;

/** A game that still takes moves; one that ended keeps its result. */
const isRunning = (phase: GamePhase) =>
  phase !== "finished" && phase !== "error" && phase !== "disposed";

/**
 * Whether the board fits the terminal when the game screen opens. Call it
 * before `useGameEngine`, and start the game only when `tooNarrow` is null.
 */
export const useInitialTerminalFit = (size: BoardSize) => {
  const { stdout } = useStdout();
  const [tooNarrow, setTooNarrow] = useState<TooNarrow | null>(() => {
    const columns = terminalColumns(stdout) ?? DEFAULT_COLUMNS;
    return columns < getRequiredColumns(size)
      ? { reason: "start", columns }
      : null;
  });
  return { tooNarrow, setTooNarrow };
};

type Props = {
  engine: Pick<GameEngine, "getSnapshot" | "dispose">;
  size: BoardSize;
  /** From `useInitialTerminalFit`; once set, it stays until the screen closes. */
  tooNarrow: TooNarrow | null;
  setTooNarrow: (tooNarrow: TooNarrow) => void;
  restart: () => void;
};

/**
 * Stops a running game when the window becomes too narrow for its board,
 * and checks the width again before a restart. Either disposes the game and
 * sets `tooNarrow`, which nothing clears. A game that has ended keeps its
 * result; `fits` then tells whether its board can be drawn.
 */
export const useStopWhenTooNarrow = ({
  engine,
  size,
  tooNarrow,
  setTooNarrow,
  restart,
}: Props) => {
  const { stdout } = useStdout();
  const required = getRequiredColumns(size);

  // Decided in the resize event, not during render.
  const columns = useTerminalColumns((next) => {
    if (tooNarrow !== null || next >= required) return;
    if (!isRunning(engine.getSnapshot().phase)) return;
    engine.dispose();
    setTooNarrow({ reason: "stopped", columns: next });
  });

  const checkedRestart = useCallback(() => {
    const current = terminalColumns(stdout) ?? DEFAULT_COLUMNS;
    if (current >= required) {
      restart();
      return;
    }
    engine.dispose();
    setTooNarrow({ reason: "start", columns: current });
  }, [stdout, required, restart, engine, setTooNarrow]);

  return { fits: columns >= required, restart: checkedRestart };
};
