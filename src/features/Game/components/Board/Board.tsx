import type { BoardField, VanishingState } from "../../engine/gameEngine";
import type { WinningLines } from "./boardAdapter";

import { Box } from "ink";
import { Fragment, useMemo } from "react";

import { getCellLabelWidth, toGrid } from "./boardAdapter";
import { BoardRow } from "./components/BoardRow";
import { Border } from "./components/Border";

type BoardProps = {
  board: readonly BoardField[];
  /** Cells per row, from the game's variant. */
  columns: number;
  selectedCell: number;
  /** Lines to highlight; pass them only for the board they belong to. */
  winningLines?: WinningLines;
  /** False in history mode: the selection keeps only its brackets. */
  highlightSelection?: boolean;
  /** The cell of the AI's latest move, marked with `‹ ›`; see `getLastAIMove`. */
  lastAIMove?: number | null;
  /** The symbols that vanish next, marked with `( )`; see `getVanishing`. */
  vanishing?: VanishingState | null;
  dimColor?: boolean;
};

export const Board = ({
  board,
  columns,
  selectedCell,
  winningLines,
  highlightSelection,
  lastAIMove = null,
  vanishing = null,
  dimColor,
}: BoardProps) => {
  const grid = useMemo(
    () =>
      toGrid(
        board,
        columns,
        selectedCell,
        winningLines,
        highlightSelection,
        lastAIMove,
        vanishing,
      ),
    [
      board,
      columns,
      selectedCell,
      winningLines,
      highlightSelection,
      lastAIMove,
      vanishing,
    ],
  );
  const labelWidth = getCellLabelWidth(board.length);

  return (
    <Box flexDirection="column" alignSelf="center">
      <Border type="top" cols={columns} labelWidth={labelWidth} />
      {grid.map((cells, row) => (
        <Fragment key={row}>
          <BoardRow cells={cells} labelWidth={labelWidth} dimColor={dimColor} />
          {row < grid.length - 1 && (
            <Border type="mid" cols={columns} labelWidth={labelWidth} />
          )}
        </Fragment>
      ))}
      <Border type="bot" cols={columns} labelWidth={labelWidth} />
    </Box>
  );
};
